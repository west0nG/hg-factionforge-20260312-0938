import json
import aiosqlite
from models import SimEvent, StateChanges, ChronicleResponse


def _row_to_event(row) -> dict:
    d = dict(row)
    d['state_changes'] = json.loads(d.pop('state_changes_json'))
    return d


async def append_event(db: aiosqlite.Connection, event: SimEvent) -> None:
    """Insert a SimEvent row into sim_events table."""
    await db.execute(
        "INSERT OR IGNORE INTO sim_events (event_id, sim_id, tick, event_type, actor_faction_id, target_faction_id, narration, state_changes_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (event.event_id, event.sim_id, event.tick, event.event_type,
         event.actor_faction_id, event.target_faction_id, event.narration,
         json.dumps(event.state_changes.model_dump()))
    )
    await db.commit()


async def write_faction_snapshot(db: aiosqlite.Connection, sim_id: str, tick: int, factions: list[dict]) -> None:
    """
    Write one row per faction into faction_states.
    factions is a list from state_graph.snapshot()['factions']
    Each dict has: faction_id, name, strength, resources, territory (list), traits (list)
    """
    for faction in factions:
        await db.execute(
            "INSERT OR REPLACE INTO faction_states (sim_id, tick, faction_id, name, strength, resources, territory_json) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                sim_id,
                tick,
                faction['faction_id'],
                faction['name'],
                faction['strength'],
                faction['resources'],
                json.dumps(faction['territory']),
            )
        )
    await db.commit()


async def get_events_for_query(db: aiosqlite.Connection, sim_id: str, faction_ids: list[str]) -> list[dict]:
    """
    Retrieve all sim_events where actor_faction_id OR target_faction_id is in faction_ids.
    Returns list of dicts sorted by tick ASC.
    Used by chronicle route for NPC query answering.
    """
    if not faction_ids:
        return []

    placeholders = ','.join('?' * len(faction_ids))
    params = [sim_id] + list(faction_ids) + list(faction_ids)
    query = (
        f"SELECT * FROM sim_events "
        f"WHERE sim_id = ? AND (actor_faction_id IN ({placeholders}) OR target_faction_id IN ({placeholders})) "
        f"ORDER BY tick ASC"
    )
    async with db.execute(query, params) as cursor:
        rows = await cursor.fetchall()

    return [_row_to_event(row) for row in rows]


async def get_events_filtered(
    db: aiosqlite.Connection,
    sim_id: str,
    tick_min: int = 0,
    tick_max: int | None = None,
    faction_ids: list[str] | None = None
) -> ChronicleResponse:
    """
    Used by World Monitor GET /api/chronicle.
    Returns filtered SimEvent[] + faction states at tick_max (or latest if None).
    """
    conditions = ["sim_id = ?"]
    params: list = [sim_id]

    if tick_min > 0:
        conditions.append("tick >= ?")
        params.append(tick_min)

    if tick_max is not None:
        conditions.append("tick <= ?")
        params.append(tick_max)

    if faction_ids:
        placeholders = ','.join('?' * len(faction_ids))
        conditions.append(f"(actor_faction_id IN ({placeholders}) OR target_faction_id IN ({placeholders}))")
        params.extend(faction_ids)
        params.extend(faction_ids)

    where_clause = " AND ".join(conditions)
    query = f"SELECT * FROM sim_events WHERE {where_clause} ORDER BY tick ASC"

    async with db.execute(query, params) as cursor:
        rows = await cursor.fetchall()

    events_dicts = [_row_to_event(row) for row in rows]

    # Convert dicts back to SimEvent objects
    events = []
    for d in events_dicts:
        sc = d.pop('state_changes')
        d['state_changes'] = StateChanges(**sc)
        events.append(SimEvent(**d))

    # Determine the tick for faction states lookup
    if tick_max is not None:
        lookup_tick = tick_max
    else:
        # Find the latest tick in this sim
        async with db.execute(
            "SELECT MAX(tick) FROM sim_events WHERE sim_id = ?", (sim_id,)
        ) as cursor:
            row = await cursor.fetchone()
            lookup_tick = row[0] if row and row[0] is not None else 0

    faction_states = await get_faction_state_at_tick(db, sim_id, lookup_tick)

    return ChronicleResponse(events=events, faction_states=faction_states)


async def get_faction_state_at_tick(db: aiosqlite.Connection, sim_id: str, tick: int) -> list[dict]:
    """
    Returns faction_states snapshot at the requested tick for TickScrubber.
    If exact tick not found, use the closest tick <= requested tick.
    """
    query = (
        "SELECT DISTINCT faction_id, name, strength, resources, territory_json "
        "FROM faction_states "
        "WHERE sim_id = ? AND tick <= ? "
        "ORDER BY tick DESC"
    )
    async with db.execute(query, (sim_id, tick)) as cursor:
        rows = await cursor.fetchall()

    # Group by faction_id, keeping the highest tick row per faction
    seen: set[str] = set()
    result = []
    for row in rows:
        d = dict(row)
        faction_id = d['faction_id']
        if faction_id not in seen:
            seen.add(faction_id)
            d['territory'] = json.loads(d.pop('territory_json'))
            result.append(d)

    return result


async def export_chronicle(db: aiosqlite.Connection, sim_id: str) -> dict:
    """
    Returns all sim_events + final faction_states for JSON export.
    Format: { events: [...], faction_states: [...] }
    """
    async with db.execute(
        "SELECT * FROM sim_events WHERE sim_id = ? ORDER BY tick ASC", (sim_id,)
    ) as cursor:
        rows = await cursor.fetchall()

    events = [_row_to_event(row) for row in rows]

    # Find the latest tick
    async with db.execute(
        "SELECT MAX(tick) FROM sim_events WHERE sim_id = ?", (sim_id,)
    ) as cursor:
        row = await cursor.fetchone()
        latest_tick = row[0] if row and row[0] is not None else 0

    faction_states = await get_faction_state_at_tick(db, sim_id, latest_tick)

    return {"events": events, "faction_states": faction_states}
