from typing import Literal
from pydantic import BaseModel


class Faction(BaseModel):
    id: str
    name: str
    strength: float  # 0-100
    resources: float  # 0-100
    territory: list[str]
    traits: list[str]


class Relationship(BaseModel):
    faction_a_id: str
    faction_b_id: str
    status: Literal["allied", "neutral", "hostile"]
    tension: float  # 0-100


class SimConfig(BaseModel):
    ticks: int  # 10-200
    llm_provider: Literal["anthropic", "openai"] = "anthropic"


class FactionConfig(BaseModel):
    factions: list[Faction]
    relationships: list[Relationship]
    sim_config: SimConfig


class StateChanges(BaseModel):
    relationship_delta: dict | None = None  # {faction_a_id, faction_b_id, tension_delta}
    strength_delta: dict | None = None  # {faction_id, delta}
    territory_changes: list[dict] = []  # [{faction_id, territory, action: "gained"|"lost"}]


class SimEvent(BaseModel):
    tick: int
    event_id: str
    sim_id: str
    event_type: str  # war_declared|alliance_formed|territory_seized|betrayal|treaty_signed|raid|resource_collapse
    actor_faction_id: str
    target_faction_id: str | None = None
    narration: str
    state_changes: StateChanges


class QueryRequest(BaseModel):
    sim_id: str
    query: str


class QueryResponse(BaseModel):
    query: str
    answer: str
    source_events: list[dict]  # [{tick, event_id, narration, event_type}]
    faction_ids_mentioned: list[str]


class ChronicleResponse(BaseModel):
    events: list[SimEvent]
    faction_states: list[dict]  # [{faction_id, name, strength, resources, territory}]


class SSETickEvent(BaseModel):
    type: str  # tick_event|tick_progress|simulation_complete
    data: dict
