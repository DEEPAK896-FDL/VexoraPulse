from __future__ import annotations

import csv
import io
from typing import Any

from fastapi import APIRouter, Depends, Form, HTTPException, Query, Response
from fastapi.responses import PlainTextResponse

from app.core.security import rate_limit, verify_write_auth
from app.models.schemas import (
    BystanderVerifyRequest,
    CityId,
    CorridorRecord,
    CrashClassificationResult,
    DivertRequest,
    GeofenceCheckResult,
    IngestAlertRequest,
    LatLng,
    RankedHospital,
    SeverityLevel,
    TelemetryInput,
)
from app.services.crash_classifier import classify_crash
from app.services.geofence import check_bystander_geofence
from app.services.repository import repo
from app.services.sms import parse_sms_webhook
from app.services.triage import rank_hospitals_for_crash

router = APIRouter(prefix="/api/v1", tags=["VexoraPulse v1"])

# Connected WebSocket listeners (registered in app.main)
ws_connections: set[Any] = set()


async def broadcast_incident(event: dict[str, Any]) -> None:
    stale: list[Any] = []
    for ws in list(ws_connections):
        try:
            await ws.send_json(event)
        except Exception:
            stale.append(ws)
    for ws in stale:
        ws_connections.discard(ws)


@router.get("/health")
async def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "vexorapulse-api",
        "storage": repo.storage_mode,
    }


@router.post("/classify", response_model=CrashClassificationResult)
async def classify_endpoint(payload: TelemetryInput) -> CrashClassificationResult:
    return classify_crash(payload)


@router.post("/ingest")
async def ingest_alert(
    payload: IngestAlertRequest,
    _auth: dict[str, Any] = Depends(verify_write_auth),
) -> dict[str, Any]:
    classification = classify_crash(payload.telemetry)
    hospitals = repo.list_hospitals(payload.city)
    ranked = rank_hospitals_for_crash(hospitals, payload.coords, classification.severity)
    event = {
        "channel": "4G_HTTPS",
        "bikeId": payload.bikeId,
        "city": payload.city,
        "coords": payload.coords.model_dump(),
        "classification": classification.model_dump(),
        "topHospital": ranked[0].hospital.name if ranked and ranked[0].eligible else None,
    }
    repo.record_incident(event)
    await broadcast_incident(event)
    return event


@router.post("/ingest/sms", dependencies=[Depends(rate_limit("ingest_sms", max_requests=30, window_sec=60))])
async def ingest_sms_webhook(
    Body: str = Form(...),
    From: str = Form(default="+910000000000"),
) -> dict[str, Any]:
    parsed = parse_sms_webhook(Body)
    if not parsed:
        raise HTTPException(status_code=400, detail="Malformed VP1 SMS payload.")
    event = {
        "channel": "SMS_FALLBACK",
        "sender": From,
        "parsed": parsed,
    }
    repo.record_incident(event)
    await broadcast_incident(event)
    return {"accepted": True, **event}


@router.get("/triage", response_model=list[RankedHospital])
async def triage_hospitals(
    lat: float = Query(...),
    lng: float = Query(...),
    severity: SeverityLevel = Query(...),
    city: CityId = Query(default="coimbatore"),
) -> list[RankedHospital]:
    hospitals = repo.list_hospitals(city)
    return rank_hospitals_for_crash(hospitals, LatLng(lat=lat, lng=lng), severity)


@router.post("/hospitals/{hospital_id}/heartbeat")
async def hospital_heartbeat(
    hospital_id: str,
    _auth: dict[str, Any] = Depends(verify_write_auth),
) -> dict[str, Any]:
    updated = repo.refresh_heartbeat(hospital_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Hospital not found.")
    return {"hospital": updated.model_dump()}


@router.post("/hospitals/{hospital_id}/divert")
async def hospital_divert(
    hospital_id: str,
    body: DivertRequest,
    _auth: dict[str, Any] = Depends(verify_write_auth),
) -> dict[str, Any]:
    updated = repo.set_divert(hospital_id, body.diverted)
    if not updated:
        raise HTTPException(status_code=404, detail="Hospital not found.")
    return {"hospital": updated.model_dump()}


@router.post(
    "/bystander/verify",
    response_model=GeofenceCheckResult,
    dependencies=[Depends(rate_limit("bystander_verify", max_requests=30, window_sec=60))],
)
async def verify_bystander(body: BystanderVerifyRequest) -> GeofenceCheckResult:
    return check_bystander_geofence(
        LatLng(lat=body.bystander_lat, lng=body.bystander_lng),
        LatLng(lat=body.crash_lat, lng=body.crash_lng),
    )


@router.get("/analytics/corridors", response_model=list[CorridorRecord])
async def analytics_corridors(city: CityId | None = Query(default=None)) -> list[CorridorRecord]:
    return repo.list_corridors(city)


@router.get("/analytics/export.csv")
async def export_corridors_csv(city: CityId | None = Query(default=None)) -> Response:
    corridors = repo.list_corridors(city)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "corridor_id",
        "city",
        "corridor_name",
        "lat",
        "lng",
        "incidents_90d_simulated",
        "avg_impact_g",
        "median_response_min",
        "risk_score",
        "primary_hazard",
        "anonymized_flag",
    ])
    for c in corridors:
        writer.writerow([
            c.id,
            c.city,
            c.corridorName,
            f"{c.coords.lat:.5f}",
            f"{c.coords.lng:.5f}",
            c.incidentsLast90d,
            f"{c.avgImpactG:.1f}",
            f"{c.medianResponseMin:.1f}",
            c.riskScore,
            c.primaryHazard,
            "true_no_pii",
        ])

    return PlainTextResponse(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="vexorapulse_corridor_data.csv"'},
    )
