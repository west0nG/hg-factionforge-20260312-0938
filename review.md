# Project Review

## Product Type: web_app

## Verdict: ISSUES_FOUND

## Structure Check

All expected files are present:

**Backend (server/):**
- server/database.py — present: init_db(), get_db() via asynccontextmanager
- server/models.py — present: Faction, Relationship, SimConfig, FactionConfig, SimEvent, StateChanges, QueryRequest, QueryResponse, ChronicleResponse, SSETickEvent all defined
- server/services/llm_client.py — present: narrate_event(), answer_query(), check_api_key_status(), NARRATION_PROMPT, QUERY_PROMPT all defined
- server/services/state_graph.py — present: FactionStateGraph with from_config(), evaluate_tick(), apply_event(), snapshot()
- server/services/simulation_engine.py — present: run_simulation(), _SIM_REGISTRY, get_event_queue()
- server/services/chronicle_store.py — present: append_event(), write_faction_snapshot(), get_events_for_query(), get_events_filtered(), export_chronicle()
- server/routes/simulate.py — present: POST /api/simulate, GET /api/simulate/stream, GET /api/health
- server/routes/chronicle.py — present: GET /api/chronicle, GET /api/chronicle/export, POST /api/query
- server/main.py — present: create_app(), lifespan with init_db(), CORS for localhost:5173

**Frontend (client/src/):**
- services/api.js — present: postSimulate, getChronicle, postQuery, getExport, getHealth
- services/presets.js — present: EXAMPLE_WORLD with Iron Guild, Merchant Syndicate, Border Wardens
- hooks/useSimulation.js — present: startSimulation(), simId, status
- hooks/useSSEStream.js — present: liveEvents, streamComplete
- hooks/useChronicle.js — present: events, factionStates, loading
- components/FactionEditor/FactionEditor.jsx + FactionForm.jsx + RelationshipMatrix.jsx + ExampleWorldLoader.jsx — all present
- components/WorldMonitor/WorldMonitor.jsx + FactionGraph.jsx + EventFeed.jsx + FactionStatePanel.jsx + TickScrubber.jsx — all present
- components/NpcQuery/NpcQuery.jsx + QueryResult.jsx + CurlSnippet.jsx — all present
- App.jsx + main.jsx — present

**Config:**
- client/vite.config.js — present with proxy /api → http://localhost:8000
- client/tailwind.config.js — present with content paths and custom colors (faction-allied, faction-neutral, faction-hostile, faction-highlight)
- .env.example — present: ANTHROPIC_API_KEY, OPENAI_API_KEY, LLM_PROVIDER
- package.json — present with dev (concurrently) and build scripts

## Integration Check

**Module 1: Faction Editor Panel**
- Credentials: LLM provider selected via UI, API keys read from environment variables (ANTHROPIC_API_KEY / OPENAI_API_KEY via python-dotenv + os.environ). No hardcoded credentials.
- Health check on mount via GET /api/health shows API key status.
- Real integration confirmed.

**Module 2: Simulation Engine**
- narrate_event() calls real Anthropic SDK (AsyncAnthropic.messages.create) with model claude-haiku-4-5-20251001, or real OpenAI SDK (AsyncOpenAI.chat.completions.create) with model gpt-4o-mini.
- LLM_PROVIDER env var correctly selects provider in _get_client().
- No mock/simulated responses. Real integration confirmed.

**Module 3: Chronicle Store**
- answer_query() calls real Anthropic SDK with model claude-sonnet-4-6 or OpenAI gpt-4o.
- SQLite persistence via aiosqlite, proper insert/query operations.
- Real integration confirmed.

**Module 4: World Monitor Dashboard**
- D3 force simulation used in FactionGraph.jsx (import * as d3 from 'd3').
- Chronicle fetched from real /api/chronicle endpoint via useChronicle hook.
- TickScrubber and EventFeed correctly connected.
- Real integration confirmed.

**Module 5: NPC Query Interface**
- postQuery calls real POST /api/query, which routes through answer_query() → real LLM call.
- Query disabled until simulation status is 'complete'.
- Real integration confirmed.

## Skipped Module Check
N/A — all modules are real integrations

## Functionality Check

**Backend routes:**
- POST /api/simulate — present in routes/simulate.py. Creates sim_id UUID, inserts sim_metadata row, creates event queue, spawns background asyncio task.
- GET /api/simulate/stream — present. Uses sse_starlette EventSourceResponse, reads from queue until None sentinel.
- GET /api/health — present. Returns check_api_key_status() dict.
- GET /api/chronicle — present. Accepts sim_id, tick_min, tick_max, faction_ids (comma-separated) query params.
- POST /api/query — present. Fetches all events for sim, calls answer_query(), returns QueryResponse.
- GET /api/chronicle/export — present. Returns StreamingResponse with Content-Disposition attachment.

**SSE stream:** sse_starlette.sse.EventSourceResponse used correctly. Event generator yields JSON-serialized SSETickEvent dicts until None sentinel.

**State graph rules:** evaluate_tick() implements thresholds in priority order:
- tension > 80 AND not hostile → war_declared
- tension > 60 AND hostile → territory_seized or raid
- tension < 20 AND not allied → alliance_formed
- tension 20-60 AND hostile → treaty_signed
- strength imbalance > 30 AND hostile → betrayal
- resource < 20 → resource_collapse

All thresholds match the spec.

**LLM client models:**
- claude-haiku-4-5-20251001 used for narrate_event() (narration)
- claude-sonnet-4-6 used for answer_query() (chronicle queries)
Both correct per spec.

**Frontend composition:** App.jsx correctly composes FactionEditor + WorldMonitor + NpcQuery. useSSEStream opens EventSource at /api/simulate/stream?sim_id=...

**FactionGraph D3:** FactionGraph.jsx imports `* as d3` and uses forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide, drag. Full D3 integration confirmed.

**useSSEStream EventSource:** Opens new EventSource(url) on simId change, handles onmessage for tick_event/tick_progress/simulation_complete. Correctly closes on simulation_complete.

## Build/Verification Status

PASS — `cd client && npm run build` completed successfully with no errors or warnings.
Output: 612 modules transformed, dist/assets/index-BGD1CTTp.css (22.81 kB), dist/assets/index-DmLS99Uu.js (277.65 kB).

## Issues Found

1. Issue: CustomEvent property name mismatch for faction-highlight cross-component communication — NpcQuery.jsx dispatches the event with `detail.event_ids` (snake_case) but WorldMonitor.jsx reads `e.detail?.eventIds` (camelCase). The fallback branch checks `e.detail?.eventId` (singular), which also doesn't match. As a result, clicking "Ask" never highlights source events in the EventFeed. — File: client/src/components/NpcQuery/NpcQuery.jsx (line 31) and client/src/components/WorldMonitor/WorldMonitor.jsx (line 48) — Severity: non-blocking (query works, narration works; only the visual highlight cross-link is broken) — Fix: Change NpcQuery.jsx dispatch to use `eventIds: response.source_events.map((e) => e.event_id)` (camelCase) to match what WorldMonitor.jsx reads.
