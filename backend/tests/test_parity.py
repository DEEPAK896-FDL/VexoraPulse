from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.models.schemas import LatLng, TelemetryInput
from app.services.crash_classifier import classify_crash
from app.services.geofence import check_bystander_geofence
from app.services.sms import build_sms_payload, parse_sms_webhook
from app.services.triage import is_heartbeat_expired

VECTORS_PATH = Path(__file__).resolve().parents[2] / "shared" / "test-vectors.json"
VECTORS = json.loads(VECTORS_PATH.read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", VECTORS["crash_cases"], ids=lambda c: c["name"])
def test_crash_classification_parity(case: dict) -> None:
    res = classify_crash(TelemetryInput(**case["input"]))
    exp = case["expected"]
    assert res.path == exp["path"]
    assert res.triggered == exp["triggered"]
    assert res.requiresBuzzerCountdown == exp["requiresBuzzerCountdown"]
    assert res.severity == exp["severity"]


def test_sms_payload_parity() -> None:
    s = VECTORS["sms_case"]
    payload = build_sms_payload(
        bike_id=s["bikeId"],
        city=s["city"],
        coords=LatLng(**s["coords"]),
        impact_g=s["impactG"],
        severity=s["severity"],
        path=s["path"],
        timestamp_iso=s["timestampIso"],
    )
    assert len(payload) <= 160
    parsed = parse_sms_webhook(payload)
    assert parsed is not None
    assert parsed["bikeId"] == s["bikeId"]
    assert parsed["severity"] == s["severity"]
    assert parsed["path"] == s["path"]


@pytest.mark.parametrize("case", VECTORS["geofence_cases"], ids=lambda c: c["name"])
def test_geofence_parity(case: dict) -> None:
    res = check_bystander_geofence(LatLng(**case["bystander"]), LatLng(**case["crash"]))
    assert res.allowed == case["expectedAllowed"]


@pytest.mark.parametrize("case", VECTORS["heartbeat_cases"], ids=lambda c: c["label"])
def test_heartbeat_expiry_parity(case: dict) -> None:
    assert is_heartbeat_expired(case["ageSec"]) == case["expectedExpired"]
