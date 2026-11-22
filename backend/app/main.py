import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse

from . import ai, bridge, weekly
from .config import settings
from .db import init_schema
from .security import read_token
from .routers import auth, chat, cv, devices, discovery, engagements, farmlife, farms, home, weeklyreports, videos as videos_router, jobs, market, messages, onboarding, profiles, readings, reports, water, weather, worker_chat, workers

init_schema()


@asynccontextmanager
async def lifespan(_: FastAPI):
    bridge_worker = bridge.start()
    report_stop = weekly.start_scheduler()
    try:
        yield
    finally:
        if report_stop:
            report_stop.set()
        if bridge_worker:
            bridge_stop, worker = bridge_worker
            bridge_stop.set()
            bridge.wake.set()
            await asyncio.to_thread(worker.join)


app = FastAPI(title="Aqua API", version="0.1.0", lifespan=lifespan)


class VisitorApiKey:
    """Takes the visitor's own Anthropic API key from the X-Anthropic-Key header for this request only. It is never stored or logged."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        key = ""
        for name, value in scope.get("headers", []):
            if name == b"x-anthropic-key":
                key = value.decode("latin-1").strip()[:300]
                break
        uid = None
        for name, value in scope.get("headers", []):
            if name == b"authorization":
                auth = value.decode("latin-1")
                if auth.lower().startswith("bearer "):
                    uid = read_token(auth[7:].strip())
                break
        token = ai.request_api_key.set(key)
        who = ai.request_user_id.set(uid)
        try:
            await self.app(scope, receive, send)
        finally:
            ai.request_api_key.reset(token)
            ai.request_user_id.reset(who)


app.add_middleware(VisitorApiKey)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_methods=["*"], allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(farms.router)
app.include_router(readings.router)
app.include_router(chat.router)
app.include_router(worker_chat.router)
app.include_router(workers.router)
app.include_router(water.router)
app.include_router(weather.router)
app.include_router(market.router)
app.include_router(jobs.router)
app.include_router(devices.router)
app.include_router(profiles.router)
app.include_router(onboarding.router)
app.include_router(cv.router)
app.include_router(discovery.router)
app.include_router(engagements.router)
app.include_router(messages.router)
app.include_router(home.router)
app.include_router(farmlife.router)
app.include_router(weeklyreports.router)
app.include_router(videos_router.router)
app.include_router(reports.router)
app.mount("/uploads", StaticFiles(directory=market.uploads_dir().parent), name="uploads")


@app.get("/health")
def health():
    return {"ok": True}


# the product home page (site/) is served at /welcome/ next to the app
SITE_DIR = Path(settings.site_dir) if settings.site_dir else Path(__file__).resolve().parents[2] / "site"
if SITE_DIR.is_dir():
    @app.get("/welcome", include_in_schema=False)
    def welcome_slash():
        return RedirectResponse("/welcome/")

    app.mount("/welcome",StaticFiles(directory=SITE_DIR, html=True), name="site")

if settings.web_dir and Path(settings.web_dir).is_dir():
    app.mount("/",StaticFiles(directory=settings.web_dir, html=True), name="web")
