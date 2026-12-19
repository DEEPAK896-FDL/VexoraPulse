import { describe, expect, it } from 'vitest';
import {
  buildCorridorCsv,
  buildSmsPayload,
  checkBystanderGeofence,
  CITIES,
  classifyCrash,
  computeSupercapStatus,
  CORRIDOR_CSV_FILENAME,
  CRASH_PRESETS,
  freezeAndDumpBlackBox,
  HEARTBEAT_TTL_SEC,
  parseSmsWebhook,
  PROTOTYPE_BOM_TOTAL_INR,
  rankHospitalsForCrash,
} from '../index';

describe('VexoraPulse Crash Classifier', () => {
  it('ignores Pothole preset with explicit reason', () => {
    const res = classifyCrash(CRASH_PRESETS.pothole.input);
    expect(res.path).toBe('IGNORED');
    expect(res.triggered).toBe(false);
    expect(res.reason.toLowerCase()).toContain('3.2g');
  });

  it('ignores Flyover GPS drift preset with explicit reason', () => {
    const res = classifyCrash(CRASH_PRESETS.flyover_drift.input);
    expect(res.path).toBe('IGNORED');
    expect(res.triggered).toBe(false);
    expect(res.reason.toLowerCase()).toContain('gps drift');
  });

  it('triggers Path A on Slide/Fall preset with 15s buzzer countdown', () => {
    const res = classifyCrash(CRASH_PRESETS.slide_fall.input);
    expect(res.path).toBe('PATH_A');
    expect(res.triggered).toBe(true);
    expect(res.requiresBuzzerCountdown).toBe(true);
    expect(res.severity).toBe('Moderate');
  });

  it('triggers Path B on High-speed ejection preset even when tilt <= 60 deg', () => {
    const res = classifyCrash(CRASH_PRESETS.high_speed_ejection.input);
    expect(res.path).toBe('PATH_B');
    expect(res.triggered).toBe(true);
    expect(res.requiresBuzzerCountdown).toBe(false);
    expect(res.severity).toBe('Critical');
    expect(res.sensorNote).toContain('bike-mounted sensor; helmet BLE sensor = future work');
  });

  it('handles exact boundary: 4.0G, tilt 61 deg, gyro 4.9 deg/s, 10s -> Path A', () => {
    const res = classifyCrash({
      speedKmh: 40,
      impactG: 4.0,
      tiltDeg: 61,
      gyroDegPerSec: 4.9,
      gpsDriftKmh: 0,
      sustainSeconds: 10,
    });
    expect(res.path).toBe('PATH_A');
    expect(res.triggered).toBe(true);
  });

  it('handles exact boundary: 7.0G stays in Path A (not Path B)', () => {
    const res = classifyCrash({
      speedKmh: 50,
      impactG: 7.0,
      tiltDeg: 70,
      gyroDegPerSec: 2.0,
      gpsDriftKmh: 0,
      sustainSeconds: 10,
    });
    expect(res.path).toBe('PATH_A');
    expect(res.requiresBuzzerCountdown).toBe(true);
  });

  it('handles exact boundary: tilt === 60 deg fails Path A tilt > 60', () => {
    const res = classifyCrash({
      speedKmh: 50,
      impactG: 5.5,
      tiltDeg: 60,
      gyroDegPerSec: 2.0,
      gpsDriftKmh: 0,
      sustainSeconds: 10,
    });
    expect(res.path).toBe('IGNORED');
    expect(res.triggered).toBe(false);
  });

  it('handles exact boundary: gyro === 5 deg/s fails immobility (< 5 deg/s)', () => {
    const res = classifyCrash({
      speedKmh: 50,
      impactG: 9.0,
      tiltDeg: 80,
      gyroDegPerSec: 5.0,
      gpsDriftKmh: 0,
      sustainSeconds: 10,
    });
    expect(res.path).toBe('IGNORED');
    expect(res.triggered).toBe(false);
  });

  it('requires 10s sustain for Path A', () => {
    const res = classifyCrash({
      speedKmh: 45,
      impactG: 5.5,
      tiltDeg: 75,
      gyroDegPerSec: 1.5,
      gpsDriftKmh: 0,
      sustainSeconds: 9,
    });
    expect(res.path).toBe('IGNORED');
    expect(res.triggered).toBe(false);
  });
});

describe('Alert Cascade & Supercapacitor', () => {
  it('builds compressed SMS payload <= 160 chars and round-trips via webhook parser', () => {
    const payload = buildSmsPayload({
      bikeId: 'TN37-VP-104',
      city: 'coimbatore',
      coords: { lat: 11.0246, lng: 76.9825 },
      impactG: 11.4,
      severity: 'Critical',
      path: 'PATH_B',
      timestampIso: '2026-12-19T14:30:00.000Z',
    });
    expect(payload.length).toBeLessThanOrEqual(160);
    expect(payload.startsWith('VP1|')).toBe(true);

    const parsed = parseSmsWebhook(payload);
    expect(parsed).not.toBeNull();
    expect(parsed?.bikeId).toBe('TN37-VP-104');
    expect(parsed?.severity).toBe('Critical');
    expect(parsed?.path).toBe('PATH_B');
  });

  it('computes honest supercap metrics (5F, 5.4V, ~45J, drains within ~11s)', () => {
    const full = computeSupercapStatus(0);
    expect(full.capacitanceF).toBe(5);
    expect(full.maxVoltageV).toBe(5.4);
    expect(full.usableJoules).toBe(45);
    expect(full.remainingSeconds).toBeLessThanOrEqual(12);

    const depleted = computeSupercapStatus(15);
    expect(depleted.chargePercent).toBe(0);
    expect(depleted.remainingSeconds).toBe(0);
  });
});

describe('Bystander Geofence (150 m)', () => {
  const crash = { lat: 11.0246, lng: 76.9825 };

  it('allows bystander inside 150 m', () => {
    // ~75m north
    const near = { lat: 11.02527, lng: 76.9825 };
    const res = checkBystanderGeofence(near, crash);
    expect(res.allowed).toBe(true);
    expect(res.distanceMeters).toBeLessThanOrEqual(150);
  });

  it('rejects bystander outside 150 m anti-spam geofence', () => {
    // ~330m north
    const far = { lat: 11.0276, lng: 76.9825 };
    const res = checkBystanderGeofence(far, crash);
    expect(res.allowed).toBe(false);
    expect(res.distanceMeters).toBeGreaterThan(150);
  });
});

describe('Hospital Triage, Explainable Ranking & 4h Heartbeat TTL', () => {
  it('excludes General ER & no-blood-bank hospitals for Critical trauma and ranks winner', () => {
    const cbe = CITIES.coimbatore;
    const ranked = rankHospitalsForCrash(cbe.hospitals, cbe.defaultCrashCoords, 'Critical');
    const eligible = ranked.filter((r) => r.eligible);
    const excluded = ranked.filter((r) => !r.eligible);

    expect(eligible.length).toBeGreaterThan(0);
    expect(excluded.some((e) => e.hospital.id === 'cbe-west-ortho')).toBe(true);
    expect(excluded.some((e) => e.hospital.id === 'cbe-clinic')).toBe(true);
    expect(eligible[0].selectionReasons.length).toBeGreaterThan(0);
  });

  it('excludes hospital immediately when ER Divert/Full override is toggled', () => {
    const cbe = CITIES.coimbatore;
    const modified = cbe.hospitals.map((h) =>
      h.id === 'cbe-peelamedu-er' ? { ...h, divertOverride: true } : h,
    );
    const ranked = rankHospitalsForCrash(modified, cbe.defaultCrashCoords, 'Critical');
    const target = ranked.find((r) => r.hospital.id === 'cbe-peelamedu-er');
    expect(target?.eligible).toBe(false);
    expect(target?.exclusionReasons[0]).toContain('Divert/Full');
  });

  it('auto-expires all hospitals when fast-forwarded 4 hours (>= 14400s)', () => {
    const cbe = CITIES.coimbatore;
    const expired = cbe.hospitals.map((h) => ({
      ...h,
      heartbeatAgeSec: h.heartbeatAgeSec + HEARTBEAT_TTL_SEC,
    }));
    const ranked = rankHospitalsForCrash(expired, cbe.defaultCrashCoords, 'Critical');
    expect(ranked.every((r) => !r.eligible)).toBe(true);
    expect(ranked.every((r) => r.exclusionReasons.some((x) => x.includes('4h TTL')))).toBe(true);
  });
});

describe('Black-Box, BOM & CSV Export', () => {
  it('freezes 15s RAM buffer and dumps to flash on crash', () => {
    const bb = freezeAndDumpBlackBox(CRASH_PRESETS.high_speed_ejection.input);
    expect(bb.frozen).toBe(true);
    expect(bb.dumpedToFlash).toBe(true);
    expect(bb.tripsLogged).toBe(0);
    expect(bb.flashBytesWrittenNormal).toBe(0);
    expect(bb.samples.length).toBe(16); // -15s .. 0s
  });

  it('verifies prototype BOM equals Rs 4,080 and CSV filename matches VexoraPulse', () => {
    expect(PROTOTYPE_BOM_TOTAL_INR).toBe(4080);
    expect(CORRIDOR_CSV_FILENAME).toBe('vexorapulse_corridor_data.csv');
    const csv = buildCorridorCsv(CITIES.coimbatore.corridors);
    expect(csv).toContain('corridor_id,city,corridor_name');
    expect(csv).toContain('true_no_pii');
  });
});
