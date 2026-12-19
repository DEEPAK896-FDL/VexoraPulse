from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

CityId = Literal["chennai", "coimbatore", "madurai", "trichy"]
CrashPath = Literal["PATH_A", "PATH_B", "IGNORED"]
SeverityLevel = Literal["Low", "Moderate", "Critical"]


class LatLng(BaseModel):
    lat: float
    lng: float


class TelemetryInput(BaseModel):
    speedKmh: float = Field(ge=0, le=220)
    impactG: float = Field(ge=0, le=30)
    tiltDeg: float = Field(ge=0, le=180)
    gyroDegPerSec: float = Field(ge=0, le=500)
    gpsDriftKmh: float = Field(default=0, ge=0, le=150)
    sustainSeconds: float = Field(default=0, ge=0, le=60)


class VerdictTraceStep(BaseModel):
    step: int
    label: str
    condition: str
    passed: bool
    detail: str


class CrashClassificationResult(BaseModel):
    path: CrashPath
    triggered: bool
    requiresBuzzerCountdown: bool
    severity: SeverityLevel
    headline: str
    reason: str
    sensorNote: str
    trace: list[VerdictTraceStep]


class IngestAlertRequest(BaseModel):
    bikeId: str
    city: CityId
    coords: LatLng
    telemetry: TelemetryInput


class DivertRequest(BaseModel):
    diverted: bool


class BystanderVerifyRequest(BaseModel):
    bystander_lat: float
    bystander_lng: float
    crash_lat: float
    crash_lng: float


class GeofenceCheckResult(BaseModel):
    allowed: bool
    distanceMeters: int
    radiusMeters: int
    reason: str


class HospitalRecord(BaseModel):
    id: str
    city: CityId
    name: str
    tier: Literal["Level-1 Trauma", "Level-2 Trauma", "General ER"]
    coords: LatLng
    icuBedsAvailable: int
    hasCT: bool
    hasBloodBank: bool
    heartbeatAgeSec: int
    divertOverride: bool
    isIllustrative: Literal[True] = True


class RankedHospital(BaseModel):
    hospital: HospitalRecord
    distanceKm: float
    etaMin: int
    score: float
    eligible: bool
    exclusionReasons: list[str]
    selectionReasons: list[str]


class CorridorRecord(BaseModel):
    id: str
    city: CityId
    corridorName: str
    coords: LatLng
    incidentsLast90d: int
    avgImpactG: float
    medianResponseMin: float
    riskScore: int
    primaryHazard: str
