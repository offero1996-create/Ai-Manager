from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import get_settings
from app.database import init_db
from app.routers import projects, meetings, reports, dashboard

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # For SQLite local dev: auto-create tables on startup.
    # For PostgreSQL production: comment this out and use `alembic upgrade head` instead.
    await init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-powered project intelligence platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(meetings.router, prefix="/api")
app.include_router(reports.router, prefix="/api")


@app.get("/health")
async def health_check():
    return {"status": "ok", "version": settings.app_version}
