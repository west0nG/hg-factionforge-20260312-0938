from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse
import asyncio
import json
import uuid
from models import FactionConfig
from services import simulation_engine
from services.llm_client import check_api_key_status
import database

router = APIRouter()


@router.post("/simulate")
async def start_simulation(config: FactionConfig):
    """
    1. Generate sim_id (UUID)
    2. Insert sim_metadata row (status='running')
    3. Create event queue via simulation_engine.create_sim_queue(sim_id)
    4. Spawn background task to run simulation with its own DB connection
    5. Return {"sim_id": sim_id}
    """
    sim_id = str(uuid.uuid4())

    async with database.get_db() as db:
        await db.execute(
            "INSERT INTO sim_metadata (sim_id, config_json, total_ticks) VALUES (?, ?, ?)",
            (sim_id, config.model_dump_json(), config.sim_config.ticks),
        )
        await db.commit()

    queue = simulation_engine.create_sim_queue(sim_id)

    async def _run_sim_in_background(sim_id: str, config: FactionConfig, queue: asyncio.Queue):
        async with database.get_db() as db:
            await simulation_engine.run_simulation(sim_id, config, queue, db)

    asyncio.create_task(_run_sim_in_background(sim_id, config, queue))

    return {"sim_id": sim_id}


@router.get("/simulate/stream")
async def stream_simulation(sim_id: str):
    """
    SSE endpoint. Gets queue via simulation_engine.get_event_queue(sim_id).
    Yields SSETickEvent dicts as JSON strings until None sentinel received.
    """
    async def event_generator():
        queue = simulation_engine.get_event_queue(sim_id)
        if queue is None:
            yield {"data": json.dumps({"error": "sim not found"})}
            return
        while True:
            item = await queue.get()
            if item is None:  # sentinel
                break
            yield {"data": json.dumps(item.model_dump() if hasattr(item, "model_dump") else item)}

    return EventSourceResponse(event_generator())


@router.get("/health")
async def health():
    """Returns check_api_key_status() result."""
    return check_api_key_status()
