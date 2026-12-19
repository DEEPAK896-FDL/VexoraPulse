import { describe, expect, it } from 'vitest';
import vectors from '../../../../shared/test-vectors.json';
import {
  buildSmsPayload,
  checkBystanderGeofence,
  classifyCrash,
  isHeartbeatExpired,
  parseSmsWebhook,
} from '../index';
import type { CityId, CrashPath, SeverityLevel } from '../types';

describe('Shared Test Vectors Parity (TypeScript)', () => {
  it.each(vectors.crash_cases)('classifies $name identically', ({ input, expected }) => {
    const res = classifyCrash(input);
    expect(res.path).toBe(expected.path);
    expect(res.triggered).toBe(expected.triggered);
    expect(res.requiresBuzzerCountdown).toBe(expected.requiresBuzzerCountdown);
    expect(res.severity).toBe(expected.severity);
  });

  it('builds <=160-char SMS payload and round-trips via webhook parser', () => {
    const s = vectors.sms_case;
    const payload = buildSmsPayload({
      bikeId: s.bikeId,
      city: s.city as CityId,
      coords: s.coords,
      impactG: s.impactG,
      severity: s.severity as SeverityLevel,
      path: s.path as CrashPath,
      timestampIso: s.timestampIso,
    });
    expect(payload.length).toBeLessThanOrEqual(160);
    const parsed = parseSmsWebhook(payload);
    expect(parsed).not.toBeNull();
    expect(parsed?.bikeId).toBe(s.bikeId);
    expect(parsed?.severity).toBe(s.severity);
    expect(parsed?.path).toBe(s.path);
  });

  it.each(vectors.geofence_cases)('checks geofence $name (149/150/151m)', ({ crash, bystander, expectedAllowed }) => {
    const res = checkBystanderGeofence(bystander, crash);
    expect(res.allowed).toBe(expectedAllowed);
  });

  it.each(vectors.heartbeat_cases)('checks heartbeat expiry at $label', ({ ageSec, expectedExpired }) => {
    expect(isHeartbeatExpired(ageSec)).toBe(expectedExpired);
  });
});
