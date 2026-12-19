from __future__ import annotations

from app.models.schemas import (
    CrashClassificationResult,
    SeverityLevel,
    TelemetryInput,
    VerdictTraceStep,
)


def severity_from_impact_g(impact_g: float) -> SeverityLevel:
    if impact_g > 7:
        return "Critical"
    if impact_g >= 4:
        return "Moderate"
    return "Low"


def classify_crash(inp: TelemetryInput) -> CrashClassificationResult:
    impact_g = inp.impactG
    tilt_deg = inp.tiltDeg
    gyro = inp.gyroDegPerSec
    gps_drift = inp.gpsDriftKmh
    sustain = inp.sustainSeconds

    severity = severity_from_impact_g(impact_g)
    in_path_a = 4 <= impact_g <= 7
    in_path_b = impact_g > 7
    tilt_over_60 = tilt_deg > 60
    immobile = gyro < 5
    sustained_10s = sustain >= 10

    trace = [
        VerdictTraceStep(
            step=1,
            label="IMU Impact Gate",
            condition="Path A: 4–7G | Path B: >7G",
            passed=in_path_a or in_path_b,
            detail=f"{impact_g:.1f}G ({'Path B >7G' if in_path_b else 'Path A 4–7G' if in_path_a else 'below 4G threshold'})",
        ),
        VerdictTraceStep(
            step=2,
            label="GPS Drift Rejection",
            condition="Physical IMU required (GPS drift ignored)",
            passed=in_path_a or in_path_b,
            detail=(
                f"GPS drift {gps_drift} km/h rejected without IMU impact"
                if gps_drift > 15 and not (in_path_a or in_path_b)
                else f"GPS drift {gps_drift} km/h"
            ),
        ),
        VerdictTraceStep(
            step=3,
            label="Tilt Angle Check",
            condition="Path A requires tilt > 60° (Path B exempt)",
            passed=True if in_path_b else tilt_over_60,
            detail=(
                f"{tilt_deg}° (Path B triggers even if tilt ≤ 60°)"
                if in_path_b
                else f"{tilt_deg}° ({'> 60° passed' if tilt_over_60 else '≤ 60° failed'})"
            ),
        ),
        VerdictTraceStep(
            step=4,
            label="Post-Impact Immobility",
            condition="gyro < 5°/s",
            passed=immobile,
            detail=f"{gyro:.1f}°/s ({'< 5°/s immobile' if immobile else '≥ 5°/s active motion'})",
        ),
        VerdictTraceStep(
            step=5,
            label="Sustain / Dispatch Gate",
            condition=(
                "Path B: immediate alert"
                if in_path_b
                else "Path A: sustained 10s -> 15s 85dB buzzer countdown"
            ),
            passed=immobile if in_path_b else (in_path_a and tilt_over_60 and immobile and sustained_10s),
            detail=(
                "Immediate alert dispatched"
                if (in_path_b and immobile)
                else "Blocked: active motion"
                if in_path_b
                else "10s sustained -> 15s 85dB buzzer countdown"
                if (in_path_a and tilt_over_60 and immobile and sustained_10s)
                else f"Sustained {sustain}s (< 10s required)"
                if (in_path_a and tilt_over_60 and immobile)
                else "Gate not met"
            ),
        ),
    ]

    if in_path_b and immobile:
        return CrashClassificationResult(
            path="PATH_B",
            triggered=True,
            requiresBuzzerCountdown=False,
            severity=severity,
            headline="PATH B: IMMEDIATE CRASH ALERT",
            reason=f"abrupt high-G impact signature ({impact_g:.1f}G > 7G) + immobility ({gyro:.1f}°/s < 5°/s); tilt {tilt_deg}°",
            sensorNote="abrupt high-G impact signature + immobility (bike-mounted sensor; helmet BLE sensor = future work)",
            trace=trace,
        )

    if in_path_a and tilt_over_60 and immobile and sustained_10s:
        return CrashClassificationResult(
            path="PATH_A",
            triggered=True,
            requiresBuzzerCountdown=True,
            severity=severity,
            headline="PATH A: 15s 85dB BUZZER COUNTDOWN",
            reason=f"impact {impact_g:.1f}G (4–7G), tilt {tilt_deg}° (>60°), gyro {gyro:.1f}°/s (<5°/s) sustained {sustain}s",
            sensorNote='Bike-mounted IMU sustained lean + immobility; handlebar "I\'m OK" cancel window active (15s).',
            trace=trace,
        )

    if gps_drift > 15 and impact_g < 4:
        reason = f"flyover GPS drift: {impact_g:.1f}G, {gps_drift} km/h GPS jump without physical impact"
    elif impact_g < 4:
        reason = f"pothole/bump: {impact_g:.1f}G (<4G), {'immobile' if immobile else 'no immobility'}"
    elif not immobile:
        reason = f"motion continues: {impact_g:.1f}G, gyro {gyro:.1f}°/s (≥5°/s, no immobility)"
    elif in_path_a and not tilt_over_60:
        reason = f"upright stop: {impact_g:.1f}G (4–7G), tilt {tilt_deg}° (≤60°)"
    elif in_path_a and tilt_over_60 and immobile and not sustained_10s:
        reason = f"transient lean: {impact_g:.1f}G, tilt {tilt_deg}°, sustained {sustain}s (<10s)"
    else:
        reason = f"thresholds not met ({impact_g:.1f}G, {tilt_deg}°, {gyro:.1f}°/s)"

    return CrashClassificationResult(
        path="IGNORED",
        triggered=False,
        requiresBuzzerCountdown=False,
        severity=severity,
        headline="EVENT IGNORED — NO FALSE ALARM",
        reason=reason,
        sensorNote="Zero flash bytes written. Normal riding continues.",
        trace=trace,
    )
