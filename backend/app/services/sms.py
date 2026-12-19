from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.models.schemas import CityId, CrashPath, LatLng, SeverityLevel


def build_sms_payload(
    bike_id: str,
    city: CityId,
    coords: LatLng,
    impact_g: float,
    severity: SeverityLevel,
    path: CrashPath,
    timestamp_iso: str | None = None,
) -> str:
    sev_code = "CRIT" if severity == "Critical" else "MOD" if severity == "Moderate" else "LOW"
    path_code = "PB" if path == "PATH_B" else "PA" if path == "PATH_A" else "IG"
    iso = timestamp_iso or datetime.now(timezone.utc).isoformat()
    ts = iso[11:19].replace(":", "")
    payload = f"VP1|{bike_id}|{city}|{coords.lat:.5f},{coords.lng:.5f}|{impact_g:.1f}G|{sev_code}|{path_code}|{ts}Z"
    return payload[:160]


def parse_sms_webhook(payload: str) -> dict[str, Any] | None:
    parts = payload.strip().split("|")
    if len(parts) != 8 or parts[0] != "VP1":
        return None
    _, bike_id, city_raw, coord_str, g_str, sev_code, path_code, hhmmss_z = parts
    try:
        lat_str, lng_str = coord_str.split(",")
        lat = float(lat_str)
        lng = float(lng_str)
        impact_g = float(g_str.replace("G", ""))
    except ValueError:
        return None

    severity: SeverityLevel = (
        "Critical" if sev_code == "CRIT" else "Moderate" if sev_code == "MOD" else "Low"
    )
    path: CrashPath = (
        "PATH_B" if path_code == "PB" else "PATH_A" if path_code == "PA" else "IGNORED"
    )
    return {
        "protocol": "VP1-SMS-WEBHOOK",
        "bikeId": bike_id,
        "city": city_raw,
        "lat": lat,
        "lng": lng,
        "impactG": impact_g,
        "severity": severity,
        "path": path,
        "timestampUtc": hhmmss_z,
    }
