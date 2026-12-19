from __future__ import annotations

from copy import deepcopy
from typing import Any

from app.core.config import settings
from app.models.schemas import CityId, CorridorRecord, HospitalRecord, LatLng

try:
    import redis
except ImportError:  # pragma: no cover
    redis = None  # type: ignore[assignment]

try:
    from sqlalchemy import create_engine, text
except ImportError:  # pragma: no cover
    create_engine = None  # type: ignore[assignment]
    text = None  # type: ignore[assignment]


SEED_HOSPITALS: list[HospitalRecord] = [
    HospitalRecord(
        id="cbe-east-trauma",
        city="coimbatore",
        name="East Corridor Trauma Center (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=11.0385, lng=77.0398),
        icuBedsAvailable=6,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=420,
        divertOverride=False,
    ),
    HospitalRecord(
        id="cbe-peelamedu-er",
        city="coimbatore",
        name="Noyyal Valley Medical ER (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=11.0221, lng=77.0073),
        icuBedsAvailable=4,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=900,
        divertOverride=False,
    ),
    HospitalRecord(
        id="cbe-central-er",
        city="coimbatore",
        name="South Ring Trauma Institute (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=10.9956, lng=76.9698),
        icuBedsAvailable=2,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=1800,
        divertOverride=False,
    ),
    HospitalRecord(
        id="cbe-west-ortho",
        city="coimbatore",
        name="West Bypass Ortho & Trauma (Illustrative)",
        tier="Level-2 Trauma",
        coords=LatLng(lat=11.0195, lng=76.9512),
        icuBedsAvailable=3,
        hasCT=True,
        hasBloodBank=False,
        heartbeatAgeSec=600,
        divertOverride=False,
    ),
    HospitalRecord(
        id="cbe-clinic",
        city="coimbatore",
        name="Singanallur Urban Clinic (Illustrative)",
        tier="General ER",
        coords=LatLng(lat=10.9998, lng=77.0185),
        icuBedsAvailable=0,
        hasCT=False,
        hasBloodBank=False,
        heartbeatAgeSec=300,
        divertOverride=False,
    ),
    HospitalRecord(
        id="maa-north-trauma",
        city="chennai",
        name="Marina Central Trauma Hospital (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=13.0815, lng=80.2762),
        icuBedsAvailable=8,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=640,
        divertOverride=False,
    ),
    HospitalRecord(
        id="maa-adyar-er",
        city="chennai",
        name="Adyar River Trauma Institute (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=13.0632, lng=80.2516),
        icuBedsAvailable=5,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=320,
        divertOverride=False,
    ),
    HospitalRecord(
        id="ixm-vaigai-trauma",
        city="madurai",
        name="Vaigai North Trauma Center (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=9.9284, lng=78.1355),
        icuBedsAvailable=7,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=500,
        divertOverride=False,
    ),
    HospitalRecord(
        id="trz-delta-trauma",
        city="trichy",
        name="Kaveri Delta Trauma Center (Illustrative)",
        tier="Level-1 Trauma",
        coords=LatLng(lat=10.8125, lng=78.6789),
        icuBedsAvailable=6,
        hasCT=True,
        hasBloodBank=True,
        heartbeatAgeSec=390,
        divertOverride=False,
    ),
]

SEED_CORRIDORS: list[CorridorRecord] = [
    CorridorRecord(
        id="cor-cbe-1",
        city="coimbatore",
        corridorName="Avinashi Rd – Peelamedu Flyover Stretch",
        coords=LatLng(lat=11.0246, lng=76.9825),
        incidentsLast90d=19,
        avgImpactG=7.4,
        medianResponseMin=11.2,
        riskScore=88,
        primaryHazard="High-speed merge & night glare",
    ),
    CorridorRecord(
        id="cor-maa-1",
        city="chennai",
        corridorName="GST Rd – Kathipara Cloverleaf",
        coords=LatLng(lat=13.0068, lng=80.2206),
        incidentsLast90d=26,
        avgImpactG=7.9,
        medianResponseMin=12.6,
        riskScore=92,
        primaryHazard="Multi-ramp weaving & blind merge",
    ),
    CorridorRecord(
        id="cor-ixm-1",
        city="madurai",
        corridorName="Ring Rd – Mattuthavani Interchange",
        coords=LatLng(lat=9.9388, lng=78.1492),
        incidentsLast90d=16,
        avgImpactG=7.6,
        medianResponseMin=10.9,
        riskScore=85,
        primaryHazard="Unlit highway median breaks",
    ),
    CorridorRecord(
        id="cor-trz-1",
        city="trichy",
        corridorName="NH-83 – Mannarpuram Flyover",
        coords=LatLng(lat=10.8054, lng=78.6856),
        incidentsLast90d=14,
        avgImpactG=7.2,
        medianResponseMin=10.4,
        riskScore=80,
        primaryHazard="Flyover curve & sudden congestion",
    ),
]


class VexoraRepository:
    def __init__(self) -> None:
        self._hospitals: dict[str, HospitalRecord] = {h.id: deepcopy(h) for h in SEED_HOSPITALS}
        self._corridors: list[CorridorRecord] = deepcopy(SEED_CORRIDORS)
        self._incidents: list[dict[str, Any]] = []
        self._pg_engine = None
        self._redis = None

        if settings.database_url and create_engine is not None:
            try:
                self._pg_engine = create_engine(settings.database_url, pool_pre_ping=True)
            except Exception:
                self._pg_engine = None

        if settings.redis_url and redis is not None:
            try:
                self._redis = redis.Redis.from_url(settings.redis_url, decode_responses=True)
                self._redis.ping()
            except Exception:
                self._redis = None

    @property
    def storage_mode(self) -> str:
        if self._pg_engine is not None:
            return "postgres+postgis"
        return "in-memory"

    def list_hospitals(self, city: CityId | None = None) -> list[HospitalRecord]:
        items = list(self._hospitals.values())
        if city:
            items = [h for h in items if h.city == city]
        return items

    def set_divert(self, hospital_id: str, diverted: bool) -> HospitalRecord | None:
        h = self._hospitals.get(hospital_id)
        if not h:
            return None
        updated = h.model_copy(update={"divertOverride": diverted})
        self._hospitals[hospital_id] = updated
        return updated

    def refresh_heartbeat(self, hospital_id: str) -> HospitalRecord | None:
        h = self._hospitals.get(hospital_id)
        if not h:
            return None
        updated = h.model_copy(update={"heartbeatAgeSec": 0})
        self._hospitals[hospital_id] = updated
        if self._redis is not None:
            try:
                self._redis.setex(f"vp:heartbeat:{hospital_id}", 14400, "alive")
            except Exception:
                pass
        return updated

    def record_incident(self, event: dict[str, Any]) -> dict[str, Any]:
        self._incidents.append(event)
        return event

    def list_corridors(self, city: CityId | None = None) -> list[CorridorRecord]:
        if city:
            return [c for c in self._corridors if c.city == city]
        return list(self._corridors)


repo = VexoraRepository()
