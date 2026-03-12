from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
import json
import database
from models import QueryRequest, QueryResponse
from services import chronicle_store
from services.llm_client import answer_query

router = APIRouter()


@router.get("/chronicle")
async def get_chronicle(
    sim_id: str,
    tick_min: int = Query(default=0),
    tick_max: int | None = Query(default=None),
    faction_ids: str | None = Query(default=None)  # comma-separated string
):
    """
    Returns ChronicleResponse with filtered events + faction states.
    faction_ids param is comma-separated string -> split into list.
    """
    faction_id_list = faction_ids.split(",") if faction_ids else None
    async with database.get_db() as db:
        result = await chronicle_store.get_events_filtered(
            db, sim_id, tick_min, tick_max, faction_id_list
        )
    return result


@router.get("/chronicle/export")
async def export_chronicle(sim_id: str):
    """
    Returns complete chronicle as downloadable JSON.
    """
    async with database.get_db() as db:
        data = await chronicle_store.export_chronicle(db, sim_id)
    json_bytes = json.dumps(data, indent=2).encode()
    return StreamingResponse(
        iter([json_bytes]),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=chronicle.json"}
    )


@router.post("/query")
async def query_chronicle(request: QueryRequest):
    """
    1. Get all events for the sim
    2. Call answer_query(events, query) -> (answer, source_event_ids)
    3. Build and return QueryResponse
    """
    async with database.get_db() as db:
        async with db.execute(
            "SELECT * FROM sim_events WHERE sim_id = ? ORDER BY tick ASC",
            (request.sim_id,)
        ) as cursor:
            rows = await cursor.fetchall()

    events = []
    for row in rows:
        d = dict(row)
        d['state_changes'] = json.loads(d.pop('state_changes_json'))
        events.append(d)

    answer, source_event_ids = await answer_query(events, request.query)

    source_event_id_set = set(source_event_ids)
    source_events = [e for e in events if e['event_id'] in source_event_id_set]
    faction_ids_mentioned = list(set(
        e['actor_faction_id'] for e in source_events if e.get('actor_faction_id')
    ))

    return QueryResponse(
        query=request.query,
        answer=answer,
        source_events=source_events,
        faction_ids_mentioned=faction_ids_mentioned,
    )
