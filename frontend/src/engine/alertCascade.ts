import type {
  CascadeAttempt,
  CityId,
  CrashPath,
  LatLng,
  NetworkQuality,
  ParsedSmsWebhook,
  SeverityLevel,
  SupercapStatus,
} from './types';

export interface SmsPayloadInput {
  bikeId: string;
  city: CityId;
  coords: LatLng;
  impactG: number;
  severity: SeverityLevel;
  path: CrashPath;
  timestampIso?: string;
}

/**
 * Compresses crash alert into a <=160-character SMS payload for 2G/GSM fallback.
 * Format: VP1|<bikeId>|<city>|<lat>,<lng>|<G>G|<sev>|<path>|<hhmmssZ>
 */
export function buildSmsPayload(input: SmsPayloadInput): string {
  const sevCode = input.severity === 'Critical' ? 'CRIT' : input.severity === 'Moderate' ? 'MOD' : 'LOW';
  const pathCode = input.path === 'PATH_B' ? 'PB' : input.path === 'PATH_A' ? 'PA' : 'IG';
  const ts = (input.timestampIso ?? new Date().toISOString()).slice(11, 19).replace(/:/g, '');
  const lat = input.coords.lat.toFixed(5);
  const lng = input.coords.lng.toFixed(5);
  const g = input.impactG.toFixed(1);

  const payload = `VP1|${input.bikeId}|${input.city}|${lat},${lng}|${g}G|${sevCode}|${pathCode}|${ts}Z`;
  return payload.slice(0, 160);
}

export function parseSmsWebhook(payload: string): ParsedSmsWebhook | null {
  const parts = payload.trim().split('|');
  if (parts.length !== 8 || parts[0] !== 'VP1') return null;

  const [, bikeId, cityRaw, coordStr, gStr, sevCode, pathCode, hhmmssZ] = parts;
  const [latStr, lngStr] = coordStr.split(',');
  const lat = Number(latStr);
  const lng = Number(lngStr);
  const impactG = Number(gStr.replace('G', ''));

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(impactG)) {
    return null;
  }

  const severity: SeverityLevel =
    sevCode === 'CRIT' ? 'Critical' : sevCode === 'MOD' ? 'Moderate' : 'Low';
  const path: CrashPath =
    pathCode === 'PB' ? 'PATH_B' : pathCode === 'PA' ? 'PATH_A' : 'IGNORED';

  return {
    protocol: 'VP1-SMS-WEBHOOK',
    bikeId,
    city: cityRaw as CityId,
    lat,
    lng,
    impactG,
    severity,
    path,
    timestampUtc: hhmmssZ,
  };
}

/**
 * Supercapacitor math:
 * 2 x 2.7V 10F in series => C_eq = 5F, V_max = 5.4V.
 * Usable energy down to 3.3V modem cutoff:
 * E = 0.5 * C * (V_max^2 - V_min^2) = 0.5 * 5 * (29.16 - 10.89) = 45.675 J (~45J usable).
 * Under ~4.2W modem TX burst, usable runtime is ~10-11s (enough for one alert transmission).
 */
export function computeSupercapStatus(elapsedDrainSec = 0): SupercapStatus {
  const maxSeconds = 10.8; // ~45J / ~4.2W average modem draw
  const clampedElapsed = Math.max(0, Math.min(maxSeconds, elapsedDrainSec));
  const remainingSeconds = Number(Math.max(0, maxSeconds - clampedElapsed).toFixed(1));
  const chargePercent = Math.round((remainingSeconds / maxSeconds) * 100);

  return {
    topology: '2 × 2.7V 10F in series',
    capacitanceF: 5,
    maxVoltageV: 5.4,
    cutoffVoltageV: 3.3,
    usableJoules: 45,
    chargePercent,
    remainingSeconds,
    claimNote: 'Enough for one alert transmission (~10s of modem operation), bench-validation required.',
  };
}

export function simulateAlertCascade(network: NetworkQuality): {
  attempts: CascadeAttempt[];
  deliveredVia: '4G_HTTPS' | 'SMS_FALLBACK';
  totalLatencyMs: number;
} {
  if (network === 'good') {
    return {
      attempts: [
        {
          attempt: 1,
          channel: '4G_HTTPS',
          elapsedMs: 420,
          status: 'delivered',
          detail: 'HTTP 202 Accepted from VexoraPulse ingest endpoint (TLS 1.3)',
        },
      ],
      deliveredVia: '4G_HTTPS',
      totalLatencyMs: 420,
    };
  }

  if (network === 'weak') {
    return {
      attempts: [
        {
          attempt: 1,
          channel: '4G_HTTPS',
          elapsedMs: 1650,
          status: 'failed',
          detail: '4G LTE packet timeout (-114 dBm RSRP)',
        },
        {
          attempt: 2,
          channel: '4G_HTTPS',
          elapsedMs: 3250,
          status: 'failed',
          detail: 'TCP handshake retry failed',
        },
        {
          attempt: 3,
          channel: '4G_HTTPS',
          elapsedMs: 4900,
          status: 'delivered',
          detail: 'HTTP 202 Accepted on retry #3',
        },
      ],
      deliveredVia: '4G_HTTPS',
      totalLatencyMs: 4900,
    };
  }

  // dead zone: 3 retries in 5s fail -> auto-fallback to <=160-char SMS
  return {
    attempts: [
      {
        attempt: 1,
        channel: '4G_HTTPS',
        elapsedMs: 1600,
        status: 'failed',
        detail: 'No 4G data bearer (dead zone)',
      },
      {
        attempt: 2,
        channel: '4G_HTTPS',
        elapsedMs: 3300,
        status: 'failed',
        detail: '4G retry #2 failed (5s budget)',
      },
      {
        attempt: 3,
        channel: '4G_HTTPS',
        elapsedMs: 4950,
        status: 'failed',
        detail: '4G retry #3 failed -> triggering SMS fallback',
      },
      {
        attempt: 4,
        channel: 'SMS_FALLBACK',
        elapsedMs: 7400,
        status: 'delivered',
        detail: 'Compressed ≤160-char SMS delivered to GSM gateway & parsed via webhook',
      },
    ],
    deliveredVia: 'SMS_FALLBACK',
    totalLatencyMs: 7400,
  };
}
