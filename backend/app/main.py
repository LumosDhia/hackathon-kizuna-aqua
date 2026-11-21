import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse

from .config import settings
from .db import init_schema
from .routers import auth, farms, readings

init_schema()



app = FastAPI(title="Aqua API", version="0.1.0")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_methods=["*"], allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(farms.router)
app.include_router(readings.router)


@app.get("/health")
def health():
    return {"ok": True}


