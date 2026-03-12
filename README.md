# FactionForge

> Built by Hackathon Agents

## What is this?

**FactionForge** is a web app that helps indie RPG and strategy game developers create living, historically consistent faction worlds by running a tick-based LLM-powered faction simulation that genera

## Solution

Replace hundreds of hand-authored faction event scripts with a generative pipeline that produces a causally consistent, queryable political history — in the time it takes to configure a few faction definitions.

---

## Tech Stack

- **Framework**: React 18 (frontend) + FastAPI (Python backend)
- **Key Dependencies**:

  **Frontend (client/)**:
  - `react@^18.3` — UI component library
  - `react-dom@^18.3` — DOM rendering
  - `vite@^5.4` — build tool and dev server with HMR
  - `d3@^7.9` — force-directed faction relationship graph rendering
  - `tailwindcss@^3.4` — utility-first CSS for layout and component styling
  - `@tailwindcss/forms@^0.5` — form element normalization for faction editor inputs
  - `autoprefixer@^10.4` — PostCSS vendor prefix handling (Tailwind peer dep)
  - `postcss@^8.4` — CSS transform pipeline (Tailwind peer dep)

  **Backend (server/)**:
  - `fastapi@^0.115` — async REST API framework with built-in OpenAPI docs
  - `uvicorn@^0.32` — ASGI server for running FastAPI
  - `sse-starlette@^2.1` — Server-Sent Events support for real-time tick streaming
  - `pydantic@^2.9` — request/response data validation (FastAPI peer dep)
  - `anthropic@^0.40` — Anthropic Claude API SDK for event narration and query answering
  - `openai@^1.57` — OpenAI API SDK (alternate LLM provider)
  - `aiofiles@^24.1` — async file I/O for chronicle export
  - `python-dotenv@^1.0` — loads `.env` file into `os.environ` at startup
  - `aiosqlite@^0.20` — async SQLite driver for chronicle store persistence

  **Root (dev tooling)**:
  - `concurrently@^9.1` — runs frontend Vite dev server and backend uvicorn in parallel via single `npm run dev`

- **AI/API Strategy**:
  - LLM provider is user-selectable (Anthropic or OpenAI) in the Faction Editor Panel UI; the backend reads `LLM_PROVIDER` from `.env` (default: `anthropic`) and routes to the appropriate SDK.
  - **Anthropic**: `anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])` — uses `claude-haiku-4-5` for event narration (fast, low cost per tick) and `claude-sonnet-4-6` for query answering (richer synthesis).
  - **OpenAI**: `openai.AsyncOpenAI(api_key=os.environ["OPENAI_API_KEY"])` — uses `gpt-4o-mini` for narration, `gpt-4o` for query answering.
  - All API credentials read from environment variables only. Never hardcoded.
  - LLM is called **only** for: (a) generating event narration prose after deterministic rules fire, and (b) synthesizing chronicle query answers. Simulation decisions (which event type fires) are deterministic Python logic.

- **Build/Verify Command**: `cd client && npm run build` (Vite production build; exits cleanly with no dangling processes)

---

## Getting Started

```bash
npm install
npm run dev
```

## Project Structure

```
demo/
├── client/                          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── FactionEditor/
│   │   │   │   ├── FactionEditor.jsx        # Module 1 root: faction list + relationship matrix + run button
│   │   │   │   ├── FactionForm.jsx          # Individual faction card: name/strength/resources/territory/traits inputs
│   │   │   │   ├── RelationshipMatrix.jsx   # NxN grid of status dropdowns and tension sliders for all faction pairs
│   │   │   │   └── ExampleWorldLoader.jsx   # "Load Example World" preset button — populates Iron Guild / Merchant Syndicate / Border Wardens
│   │   │   ├── WorldMonitor/
│   │   │   │   ├── WorldMonitor.jsx         # Module 4 root: graph + event feed + tick scrubber + export button
│   │   │   │   ├── FactionGraph.jsx         # D3 force-directed graph: nodes = factions, edges = relationships colored by status/tension
│   │   │   │   ├── EventFeed.jsx            # Scrollable timeline of SimEvent cards (tick, event_type badge, narration text)
│   │   │   │   ├── FactionStatePanel.jsx    # Sidebar showing current strength/resources/territory per faction
│   │   │   │   └── TickScrubber.jsx         # Range slider (0–max_tick) that re-fetches chronicle state at selected tick
│   │   │   └── NpcQuery/
│   │   │       ├── NpcQuery.jsx             # Module 5 root: query input box + answer render + source event highlight trigger
│   │   │       ├── QueryResult.jsx          # Renders answer prose + source_events cards + curl snippet
│   │   │       └── CurlSnippet.jsx          # Displays formatted curl command for the last query (copy-to-clipboard)
│   │   ├── hooks/
│   │   │   ├── useSimulation.js             # Manages simulation state: config, status (idle/running/complete), sim_id; wraps POST /api/simulate
│   │   │   ├── useSSEStream.js              # Subscribes to GET /api/simulate/stream SSE; appends incoming SimEvents to local state
│   │   │   └── useChronicle.js              # Fetches GET /api/chronicle with tick/faction filters; used by TickScrubber and EventFeed
│   │   ├── services/
│   │   │   ├── api.js                       # All fetch() wrappers: postSimulate, getChronicle, postQuery, getExport
│   │   │   └── presets.js                   # Static EXAMPLE_WORLD FactionConfig object (Iron Guild / Merchant Syndicate / Border Wardens)
│   │   ├── App.jsx                          # Root layout: left panel (FactionEditor) + right panel (WorldMonitor) + bottom (NpcQuery)
│   │   ├── main.jsx                         # ReactDOM.createRoot entry point
│   │   └── index.css                        # Tailwind @base/@components/@utilities directives
│   ├── index.html                           # Vite HTML template — mounts <div id="root">
│   ├── vite.config.js                       # Vite config: proxy /api → http://localhost:8000
│   ├── tailwind.config.js                   # Tailwind content paths + custom faction status colors
│   └── package.json                         # Client-only dependencies
│
├── server/
│   ├── main.py                              # FastAPI app factory: mounts routers, configures CORS, loads .env, initializes DB
│   ├── database.py                          # aiosqlite setup: creates sim_events and faction_states tables; get_db() context manager
│   ├── models.py                            # Pydantic models: Faction, Relationship, SimConfig, FactionConfig, SimEvent, QueryRequest, QueryResponse
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── simulate.py                      # POST /api/simulate (start sim, return sim_id), GET /api/simulate/stream (SSE tick events)
│   │   └── chronicle.py                     # GET /api/chronicle (filtered events + faction states), GET /api/chronicle/export, POST /api/query
│   ├── services/
│   │   ├── __init__.py
│   │   ├── simulation_engine.py             # Core tick loop: deterministic rule evaluation → LLM narration → state mutation → DB write → SSE emit
│   │   ├── chronicle_store.py               # aiosqlite CRUD: append_event(), get_events_for_query(), get_events_filtered(), get_faction_state_at_tick()
│   │   ├── llm_client.py                    # LLM provider abstraction: narrate_event(state, event_type) → str, answer_query(events, query) → QueryResponse
│   │   └── state_graph.py                   # In-memory FactionStateGraph: apply_event(SimEvent) mutates strength/tension/territory; snapshot_at(tick) → dict
│   └── requirements.txt                     # Pinned Python dependencies
│
├── package.json                             # Root: scripts (dev, build, install:all) using concurrently
├── .env.example                             # Template listing all required env vars with comments
└── README.md                                # Setup + run instructions
```

---

---

*This project was built autonomously by Hackathon Agents — an AI system that discovers problems, designs products, and builds demos without human intervention.*
