from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "vexorapulse-api"


def test_classify_and_ingest_and_sms() -> None:
    res = client.post(
        "/api/v1/classify",
        json={
            "speedKmh": 76,
            "impactG": 11.4,
            "tiltDeg": 42,
            "gyroDegPerSec": 1.2,
            "gpsDriftKmh": 5,
            "sustainSeconds": 10,
        },
    )
    assert res.status_code == 200
    assert res.json()["path"] == "PATH_B"

    ing = client.post(
        "/api/v1/ingest",
        json={
            "bikeId": "TN37-VP-104",
            "city": "coimbatore",
            "coords": {"lat": 11.0246, "lng": 76.9825},
            "telemetry": {
                "speedKmh": 76,
                "impactG": 11.4,
                "tiltDeg": 42,
                "gyroDegPerSec": 1.2,
                "gpsDriftKmh": 5,
                "sustainSeconds": 10,
            },
        },
    )
    assert ing.status_code == 200
    assert ing.json()["channel"] == "4G_HTTPS"

    sms = client.post(
        "/api/v1/ingest/sms",
        data={
            "From": "+919876543210",
            "Body": "VP1|TN37-VP-104|coimbatore|11.02460,76.98250|11.4G|CRIT|PB|143000Z",
        },
    )
    assert sms.status_code == 200
    assert sms.json()["accepted"] is True


def test_triage_divert_and_heartbeat() -> None:
    res = client.get("/api/v1/triage?lat=11.0246&lng=76.9825&severity=Critical&city=coimbatore")
    assert res.status_code == 200
    ranked = res.json()
    assert len(ranked) >= 3
    top_id = ranked[0]["hospital"]["id"]

    div = client.post(f"/api/v1/hospitals/{top_id}/divert", json={"diverted": True})
    assert div.status_code == 200
    assert div.json()["hospital"]["divertOverride"] is True

    # Re-triage excludes diverted hospital
    res2 = client.get("/api/v1/triage?lat=11.0246&lng=76.9825&severity=Critical&city=coimbatore")
    top_after = res2.json()[0]
    assert top_after["hospital"]["id"] != top_id

    # Restore divert & refresh heartbeat
    client.post(f"/api/v1/hospitals/{top_id}/divert", json={"diverted": False})
    hb = client.post(f"/api/v1/hospitals/{top_id}/heartbeat")
    assert hb.status_code == 200
    assert hb.json()["hospital"]["heartbeatAgeSec"] == 0


def test_bystander_verify_and_analytics_csv() -> None:
    ok_res = client.post(
        "/api/v1/bystander/verify",
        json={
            "bystander_lat": 11.0252,
            "bystander_lng": 76.9825,
            "crash_lat": 11.0246,
            "crash_lng": 76.9825,
        },
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["allowed"] is True

    bad_res = client.post(
        "/api/v1/bystander/verify",
        json={
            "bystander_lat": 11.0276,
            "bystander_lng": 76.9825,
            "crash_lat": 11.0246,
            "crash_lng": 76.9825,
        },
    )
    assert bad_res.status_code == 200
    assert bad_res.json()["allowed"] is False

    cor = client.get("/api/v1/analytics/corridors?city=coimbatore")
    assert cor.status_code == 200
    assert len(cor.json()) >= 1

    csv_res = client.get("/api/v1/analytics/export.csv")
    assert csv_res.status_code == 200
    assert "true_no_pii" in csv_res.text
