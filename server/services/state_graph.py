import random
from dataclasses import dataclass, field
from models import FactionConfig, SimEvent


def clamp(value: float, min_val: float, max_val: float) -> float:
    return max(min_val, min(max_val, value))


def pair_key(a_id: str, b_id: str) -> tuple[str, str]:
    """Returns a canonical sorted pair key."""
    return tuple(sorted([a_id, b_id]))


@dataclass
class FactionState:
    faction_id: str
    name: str
    strength: float  # 0-100
    resources: float  # 0-100
    territory: list[str] = field(default_factory=list)
    traits: list[str] = field(default_factory=list)


@dataclass
class RelationshipState:
    faction_a_id: str
    faction_b_id: str
    status: str  # allied|neutral|hostile
    tension: float  # 0-100


class FactionStateGraph:
    def __init__(self):
        self.factions: dict[str, FactionState] = {}
        self.relationships: dict[tuple, RelationshipState] = {}

    @classmethod
    def from_config(cls, config: FactionConfig) -> "FactionStateGraph":
        graph = cls()
        for f in config.factions:
            graph.factions[f.id] = FactionState(
                faction_id=f.id,
                name=f.name,
                strength=clamp(f.strength, 0, 100),
                resources=clamp(f.resources, 0, 100),
                territory=list(f.territory),
                traits=list(f.traits),
            )
        for r in config.relationships:
            key = pair_key(r.faction_a_id, r.faction_b_id)
            graph.relationships[key] = RelationshipState(
                faction_a_id=r.faction_a_id,
                faction_b_id=r.faction_b_id,
                status=r.status,
                tension=clamp(r.tension, 0, 100),
            )
        return graph

    def evaluate_tick(self) -> list[dict]:
        """
        Evaluates the current tick and returns a list of events to fire.
        At most one event per faction pair per tick.
        Rule thresholds checked in priority order.
        """
        events = []
        fired_pairs: set[tuple] = set()

        # Check resource collapse first (no pair, just actor)
        for faction_id, faction in self.factions.items():
            if faction.resources < 20:
                events.append({
                    "event_type": "resource_collapse",
                    "actor_faction_id": faction_id,
                    "target_faction_id": None,
                })

        # Check pair-based events
        for key, rel in self.relationships.items():
            if key in fired_pairs:
                continue

            a_id = rel.faction_a_id
            b_id = rel.faction_b_id
            a = self.factions.get(a_id)
            b = self.factions.get(b_id)
            if not a or not b:
                continue

            event_fired = False

            # Priority 1: tension > 80 AND not hostile → war_declared
            if rel.tension > 80 and rel.status != "hostile":
                events.append({
                    "event_type": "war_declared",
                    "actor_faction_id": a_id,
                    "target_faction_id": b_id,
                })
                event_fired = True

            # Priority 2: tension > 60 AND hostile → territory_seized or raid
            elif rel.tension > 60 and rel.status == "hostile":
                event_type = random.choice(["territory_seized", "raid"])
                # Actor is the stronger one (aggressor)
                if a.strength >= b.strength:
                    actor, target = a_id, b_id
                else:
                    actor, target = b_id, a_id
                events.append({
                    "event_type": event_type,
                    "actor_faction_id": actor,
                    "target_faction_id": target,
                })
                event_fired = True

            # Priority 3: tension < 20 AND not allied → alliance_formed
            elif rel.tension < 20 and rel.status != "allied":
                events.append({
                    "event_type": "alliance_formed",
                    "actor_faction_id": a_id,
                    "target_faction_id": b_id,
                })
                event_fired = True

            # Priority 4: tension 20-60 AND hostile → treaty_signed
            elif 20 <= rel.tension <= 60 and rel.status == "hostile":
                events.append({
                    "event_type": "treaty_signed",
                    "actor_faction_id": a_id,
                    "target_faction_id": b_id,
                })
                event_fired = True

            # Priority 5: strength imbalance > 30 AND hostile → betrayal
            elif abs(a.strength - b.strength) > 30 and rel.status == "hostile":
                # Stronger faction betrays
                if a.strength > b.strength:
                    actor, target = a_id, b_id
                else:
                    actor, target = b_id, a_id
                events.append({
                    "event_type": "betrayal",
                    "actor_faction_id": actor,
                    "target_faction_id": target,
                })
                event_fired = True

            if not event_fired:
                # Natural tension drift: ±2 randomly when no event fires for this pair
                drift = random.uniform(-2, 2)
                rel.tension = clamp(rel.tension + drift, 0, 100)

            if event_fired:
                fired_pairs.add(key)

        return events

    def apply_event(self, event: SimEvent) -> None:
        """Mutates faction strengths, resources, tensions, territories based on a SimEvent."""
        sc = event.state_changes

        # Apply strength deltas
        if sc.strength_delta:
            for faction_id, delta in sc.strength_delta.items():
                if faction_id in self.factions:
                    f = self.factions[faction_id]
                    f.strength = clamp(f.strength + delta, 0, 100)

        # Apply relationship deltas
        if sc.relationship_delta:
            rd = sc.relationship_delta
            a_id = rd.get("faction_a_id")
            b_id = rd.get("faction_b_id")
            tension_delta = rd.get("tension_delta", 0)
            if a_id and b_id:
                key = pair_key(a_id, b_id)
                if key in self.relationships:
                    rel = self.relationships[key]
                    rel.tension = clamp(rel.tension + tension_delta, 0, 100)
                    # Update status based on new tension
                    if rel.tension > 70:
                        rel.status = "hostile"
                    elif rel.tension < 25:
                        rel.status = "allied"
                    else:
                        rel.status = "neutral"

        # Apply territory changes
        for tc in sc.territory_changes:
            faction_id = tc.get("faction_id")
            territory = tc.get("territory")
            action = tc.get("action")
            if not (faction_id and territory and action):
                continue
            if faction_id in self.factions:
                f = self.factions[faction_id]
                if action == "gained" and territory not in f.territory:
                    f.territory.append(territory)
                elif action == "lost" and territory in f.territory:
                    f.territory.remove(territory)

        # Apply event-type-specific state updates
        self._apply_event_type_effects(event)

    def _apply_event_type_effects(self, event: SimEvent) -> None:
        """Apply direct effects based on event type."""
        actor_id = event.actor_faction_id
        target_id = event.target_faction_id
        event_type = event.event_type

        actor = self.factions.get(actor_id)
        target = self.factions.get(target_id) if target_id else None

        if event_type == "war_declared":
            key = pair_key(actor_id, target_id) if target_id else None
            if key and key in self.relationships:
                self.relationships[key].status = "hostile"
                self.relationships[key].tension = clamp(
                    self.relationships[key].tension + 15, 0, 100
                )

        elif event_type == "alliance_formed":
            key = pair_key(actor_id, target_id) if target_id else None
            if key and key in self.relationships:
                self.relationships[key].status = "allied"
                self.relationships[key].tension = clamp(
                    self.relationships[key].tension - 20, 0, 100
                )

        elif event_type == "treaty_signed":
            key = pair_key(actor_id, target_id) if target_id else None
            if key and key in self.relationships:
                if self.relationships[key].status == "hostile":
                    self.relationships[key].status = "neutral"
                self.relationships[key].tension = clamp(
                    self.relationships[key].tension - 15, 0, 100
                )

        elif event_type == "resource_collapse":
            if actor:
                actor.resources = clamp(actor.resources - 15, 0, 100)
                actor.strength = clamp(actor.strength - 10, 0, 100)

        elif event_type in ("territory_seized", "raid"):
            if actor and target:
                # Transfer a territory if available
                if target.territory:
                    seized = random.choice(target.territory)
                    target.territory.remove(seized)
                    if seized not in actor.territory:
                        actor.territory.append(seized)
                actor.resources = clamp(actor.resources + 10, 0, 100)
                target.resources = clamp(target.resources - 10, 0, 100)

        elif event_type == "betrayal":
            if actor and target:
                target.strength = clamp(target.strength - 15, 0, 100)
                key = pair_key(actor_id, target_id)
                if key in self.relationships:
                    self.relationships[key].status = "hostile"
                    self.relationships[key].tension = clamp(
                        self.relationships[key].tension + 25, 0, 100
                    )

    def snapshot(self) -> dict:
        """Returns serializable current state for LLM prompt injection and DB write."""
        factions = [
            {
                "faction_id": f.faction_id,
                "name": f.name,
                "strength": f.strength,
                "resources": f.resources,
                "territory": f.territory,
                "traits": f.traits,
            }
            for f in self.factions.values()
        ]
        relationships = [
            {
                "faction_a_id": r.faction_a_id,
                "faction_b_id": r.faction_b_id,
                "status": r.status,
                "tension": r.tension,
            }
            for r in self.relationships.values()
        ]
        return {"factions": factions, "relationships": relationships}
