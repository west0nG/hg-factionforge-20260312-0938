from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB on startup
    from database import init_db
    await init_db()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="FactionForge API", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    from routes.simulate import router as simulate_router
    from routes.chronicle import router as chronicle_router

    app.include_router(simulate_router, prefix="/api")
    app.include_router(chronicle_router, prefix="/api")

    return app


app = create_app()
