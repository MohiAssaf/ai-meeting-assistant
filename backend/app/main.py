
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import FRONTEND_ORIGINS
from app.routers import audio, health, analysis

app = FastAPI(
    title="AI Audio Transcription & Summarization API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(audio.router, prefix="/api")
app.include_router(analysis.router, prefix="/api")
