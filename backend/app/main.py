from __future__ import annotations

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers.v1 import router as v1_router, ws_connections

app = FastAPI(
    title="VexoraPulse API",
    description="Autonomous two-wheeler crash detection, 4G/SMS ingest, explainable trauma triage, and anonymized corridor analytics.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://127.0.0.1:4173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(v1_router)


@app.websocket("/ws/incidents")
async def incidents_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    ws_connections.add(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_connections.discard(websocket)
