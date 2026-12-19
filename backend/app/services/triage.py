from __future__ import annotations

from app.models.schemas import HospitalRecord, LatLng, RankedHospital, SeverityLevel
from app.services.geofence import haversine_distance_meters

HEARTBEAT_TTL_SEC = 4 * 3600  # 14,400s


def is_heartbeat_expired(heartbeat_age_sec: int) -> bool:
    return heartbeat_age_sec >= HEARTBEAT_TTL_SEC


def format_heartbeat_ttl(heartbeat_age_sec: int) -> str:
    remaining = max(0, HEARTBEAT_TTL_SEC - heartbeat_age_sec)
    if remaining == 0:
        return "EXPIRED (>4h TTL)"
    hours = remaining // 3600
    mins = (remaining % 3600) // 60
    return f"{hours}h {mins:02d}m TTL"


def rank_hospitals_for_crash(
    hospitals: list[HospitalRecord],
    crash_coords: LatLng,
    severity: SeverityLevel,
) -> list[RankedHospital]:
    ranked: list[RankedHospital] = []
    for hospital in hospitals:
        dist_m = haversine_distance_meters(crash_coords, hospital.coords)
        distance_km = round(dist_m / 1000, 2)
        eta_min = max(3, round(distance_km / 0.6 + 2))

        exclusions: list[str] = []
        if hospital.divertOverride:
            exclusions.append("ER Divert/Full override active")
        if is_heartbeat_expired(hospital.heartbeatAgeSec):
            exclusions.append("Stale heartbeat (>4h TTL auto-expired)")
        if severity == "Critical":
            if hospital.icuBedsAvailable <= 0:
                exclusions.append("0 ICU beds available for Critical trauma")
            if not hospital.hasCT:
                exclusions.append("No CT scanner for Critical head/internal trauma")
            if not hospital.hasBloodBank:
                exclusions.append("No Blood Bank on-site for Critical hemorrhage")
        elif severity == "Moderate":
            if hospital.icuBedsAvailable <= 0 and hospital.tier == "General ER":
                exclusions.append("General ER without ICU backup for Moderate crash")
            if not hospital.hasCT:
                exclusions.append("No CT scanner for Moderate trauma")

        eligible = len(exclusions) == 0
        score = 0.0
        selection_reasons: list[str] = []
        if eligible:
            distance_score = max(0.0, 45.0 - distance_km * 3.5)
            tier_score = (
                30.0
                if hospital.tier == "Level-1 Trauma"
                else 18.0
                if hospital.tier == "Level-2 Trauma"
                else 8.0
            )
            bed_score = min(15.0, hospital.icuBedsAvailable * 2.5)
            freshness_score = max(
                0.0, 10.0 - (hospital.heartbeatAgeSec / HEARTBEAT_TTL_SEC) * 10.0
            )
            score = round(distance_score + tier_score + bed_score + freshness_score, 1)
            selection_reasons = [
                f"{hospital.tier} capability",
                f"{distance_km} km ({eta_min} min ETA)",
                f"{hospital.icuBedsAvailable} ICU beds, CT{' + Blood Bank' if hospital.hasBloodBank else ''}",
                f"Freshness {format_heartbeat_ttl(hospital.heartbeatAgeSec)}",
            ]

        ranked.append(
            RankedHospital(
                hospital=hospital,
                distanceKm=distance_km,
                etaMin=eta_min,
                score=score,
                eligible=eligible,
                exclusionReasons=exclusions,
                selectionReasons=selection_reasons,
            )
        )

    ranked.sort(key=lambda r: (0 if r.eligible else 1, -r.score if r.eligible else r.distanceKm))
    return ranked
