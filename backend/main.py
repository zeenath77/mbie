"""
MBIE — Multimodal Behavioral Intelligence Engine
Backend API — FastAPI + WebSocket
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import json
import asyncio
from typing import Optional
import logging

from routers import sessions, candidates, analysis, reports
from core.config import settings
from core.websocket_manager import ConnectionManager

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="MBIE — Multimodal Behavioral Intelligence Engine",
    description="Real-time AI-powered behavioral analysis for technical interviews",
    version="2.4.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# WebSocket connection manager (shared across routers)
manager = ConnectionManager()

# ─── Routers ───
app.include_router(sessions.router,   prefix="/api/sessions",   tags=["Sessions"])
app.include_router(candidates.router, prefix="/api/candidates", tags=["Candidates"])
app.include_router(analysis.router,   prefix="/api/analysis",   tags=["Analysis"])
app.include_router(reports.router,    prefix="/api/reports",    tags=["Reports"])


# ─── WebSocket: Live Analysis Stream ───
@app.websocket("/ws/session/{session_id}")
async def websocket_session(websocket: WebSocket, session_id: str):
    await manager.connect(websocket, session_id)
    logger.info(f"WS connected: session={session_id}")
    try:
        while True:
            raw = await websocket.receive_text()
            payload = json.loads(raw)
            event_type = payload.get("type")

            if event_type == "audio_chunk":
                # Forward to audio analysis service
                from services.audio_analyzer import analyze_audio_chunk
                result = await analyze_audio_chunk(payload["data"], session_id)
                await manager.send(session_id, {"type": "audio_analysis", **result})

            elif event_type == "video_frame":
                # Forward to vision analysis service
                from services.vision_analyzer import analyze_frame
                result = await analyze_frame(payload["data"], session_id)
                await manager.send(session_id, {"type": "vision_analysis", **result})

            elif event_type == "transcript_chunk":
                # NLP pipeline
                from services.nlp_analyzer import analyze_transcript
                result = await analyze_transcript(payload["text"], session_id)
                await manager.send(session_id, {"type": "nlp_analysis", **result})

            elif event_type == "ping":
                await manager.send(session_id, {"type": "pong"})

    except WebSocketDisconnect:
        manager.disconnect(session_id)
        logger.info(f"WS disconnected: session={session_id}")
    except Exception as e:
        logger.error(f"WS error [{session_id}]: {e}")
        manager.disconnect(session_id)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.4.0", "engine": "MBIE"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
