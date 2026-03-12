import asyncio
import json
import uuid
import time

from models import FactionConfig, SimEvent, StateChanges, SSETickEvent
from services.state_graph import FactionStateGraph
from services.llm_client import narrate_event

# Module-level registry: sim_id -> asyncio.Queue
_SIM_REGISTRY: dict[str, asyncio.Queue] = {}


def get_event_queue(sim_id: str) -> asyncio.Queue | None:
    return _SIM_REGISTRY.get(sim_id)


def create_sim_queue(sim_id: str) -> asyncio.Queue:
    q = asyncio.Queue()
    _SIM_REGISTRY[sim_id] = q
    return q


async def run_simulation(
    sim_id: str,
    config: FactionConfig,
    event_queue: asyncio.Queue,
    db,
) -> None:
    """
    Main tick loop. For each tick:
    1. Call state_graph.evaluate_tick() -> list of candidate events
    2. For each candidate: call llm_client.narrate_event() -> narration + delta
    3. Build SimEvent with state_changes from delta
    4. Call chronicle_store.append_event(db, event)
    5. Call chronicle_store.write_faction_snapshot(db, sim_id, tick, factions)
    6. Push SSETickEvent to event_queue
    7. Apply event to state_graph

    On completion:
    - Push simulation_complete SSETickEvent
    - Update sim_metadata status='complete' in DB
    - Put None sentinel in queue (signals SSE route to close)
    """
    from services import chronicle_store  # avoid potential circular import

    state_graph = FactionStateGraph.from_config(config)
    total_ticks = config.sim_config.ticks
    total_event_count = 0

    try:
        for tick in range(1, total_ticks + 1):
            candidate_events = state_graph.evaluate_tick()

            for candidate in candidate_events:
                event_type = candidate["event_type"]
                actor_id = candidate["actor_faction_id"]
                target_id = candidate.get("target_faction_id")

                actor_faction = state_graph.factions.get(actor_id)
                actor_name = actor_faction.name if actor_faction else actor_id

                target_faction = state_graph.factions.get(target_id) if target_id else None
                target_name = target_faction.name if target_faction else ""

                state_snapshot = state_graph.snapshot()

                narration, delta_dict = await narrate_event(
                    state_snapshot, event_type, actor_name, target_name
                )

                tension_delta = delta_dict.get("tension_delta", 0)
                strength_delta_actor = delta_dict.get("strength_delta_actor", 0)
                strength_delta_target = delta_dict.get("strength_delta_target", 0)

                # Build StateChanges
                strength_delta: dict | None = None
                if actor_id and strength_delta_actor != 0:
                    strength_delta = {actor_id: strength_delta_actor}
                if target_id and strength_delta_target != 0:
                    if strength_delta is None:
                        strength_delta = {}
                    strength_delta[target_id] = strength_delta_target

                relationship_delta: dict | None = None
                if actor_id and target_id and tension_delta != 0:
                    relationship_delta = {
                        "faction_a_id": actor_id,
                        "faction_b_id": target_id,
                        "tension_delta": tension_delta,
                    }

                state_changes = StateChanges(
                    relationship_delta=relationship_delta,
                    strength_delta=strength_delta,
                    territory_changes=[],
                )

                event = SimEvent(
                    tick=tick,
                    event_id=str(uuid.uuid4()),
                    sim_id=sim_id,
                    event_type=event_type,
                    actor_faction_id=actor_id,
                    target_faction_id=target_id,
                    narration=narration,
                    state_changes=state_changes,
                )

                await chronicle_store.append_event(db, event)

                await event_queue.put(
                    SSETickEvent(type="tick_event", data=event.model_dump())
                )

                state_graph.apply_event(event)
                total_event_count += 1

            # Write faction snapshot for this tick (enables scrubber replay)
            snapshot = state_graph.snapshot()
            await chronicle_store.write_faction_snapshot(
                db, sim_id, tick, snapshot["factions"]
            )

            # Push tick progress
            await event_queue.put(
                SSETickEvent(
                    type="tick_progress",
                    data={"tick": tick, "total_ticks": total_ticks},
                )
            )

        # Simulation complete
        await db.execute(
            "UPDATE sim_metadata SET status='complete', events_generated=?, completed_at=? WHERE sim_id=?",
            (total_event_count, time.time(), sim_id),
        )
        await db.commit()

        await event_queue.put(
            SSETickEvent(
                type="simulation_complete",
                data={"sim_id": sim_id, "total_events": total_event_count},
            )
        )

    except Exception as exc:
        error_msg = str(exc)
        await event_queue.put(
            SSETickEvent(
                type="simulation_complete",
                data={"sim_id": sim_id, "total_events": total_event_count, "error": error_msg},
            )
        )

    finally:
        # Sentinel: signals SSE route to close the stream
        await event_queue.put(None)
