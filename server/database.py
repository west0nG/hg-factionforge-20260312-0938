import aiosqlite
from contextlib import asynccontextmanager

DB_PATH = "factionforge.db"

CREATE_SIM_EVENTS = """
CREATE TABLE IF NOT EXISTS sim_events (
    event_id TEXT PRIMARY KEY,
    sim_id TEXT NOT NULL,
    tick INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    actor_faction_id TEXT NOT NULL,
    target_faction_id TEXT,
    narration TEXT NOT NULL,
    state_changes_json TEXT NOT NULL,
    created_at REAL DEFAULT (unixepoch('now', 'subsec'))
);
"""

CREATE_SIM_EVENTS_IDX_TICK = """
CREATE INDEX IF NOT EXISTS idx_sim_events_sim_tick ON sim_events(sim_id, tick);
"""

CREATE_SIM_EVENTS_IDX_FACTIONS = """
CREATE INDEX IF NOT EXISTS idx_sim_events_factions ON sim_events(sim_id, actor_faction_id, target_faction_id);
"""

CREATE_FACTION_STATES = """
CREATE TABLE IF NOT EXISTS faction_states (
    sim_id TEXT NOT NULL,
    tick INTEGER NOT NULL,
    faction_id TEXT NOT NULL,
    name TEXT NOT NULL,
    strength REAL NOT NULL,
    resources REAL NOT NULL,
    territory_json TEXT NOT NULL,
    PRIMARY KEY (sim_id, tick, faction_id)
);
"""

CREATE_SIM_METADATA = """
CREATE TABLE IF NOT EXISTS sim_metadata (
    sim_id TEXT PRIMARY KEY,
    config_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'running',
    total_ticks INTEGER NOT NULL,
    events_generated INTEGER DEFAULT 0,
    started_at REAL DEFAULT (unixepoch('now', 'subsec')),
    completed_at REAL
);
"""


async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(CREATE_SIM_EVENTS)
        await db.execute(CREATE_SIM_EVENTS_IDX_TICK)
        await db.execute(CREATE_SIM_EVENTS_IDX_FACTIONS)
        await db.execute(CREATE_FACTION_STATES)
        await db.execute(CREATE_SIM_METADATA)
        await db.commit()


@asynccontextmanager
async def get_db():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        yield db
