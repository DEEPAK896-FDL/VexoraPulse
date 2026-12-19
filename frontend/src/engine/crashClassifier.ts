import type {
  CrashClassificationResult,
  CrashPresetId,
  ImuSample,
  SeverityLevel,
  TelemetryInput,
  VerdictTraceStep,
} from './types';

export interface CrashPreset {
  id: CrashPresetId;
  label: string;
  description: string;
  input: TelemetryInput;
}

export const CRASH_PRESETS: Record<CrashPresetId, CrashPreset> = {
  pothole: {
    id: 'pothole',
    label: 'Pothole',
    description: 'Sharp vertical jolt on rough road; bike stays upright and moving.',
    input: {
      speedKmh: 38,
      impactG: 3.2,
      tiltDeg: 14,
      gyroDegPerSec: 28,
      gpsDriftKmh: 2,
      sustainSeconds: 0,
    },
  },
  flyover_drift: {
    id: 'flyover_drift',
    label: 'Flyover GPS drift',
    description: 'Multipath GPS speed jump under concrete flyover with no physical impact.',
    input: {
      speedKmh: 46,
      impactG: 0.8,
      tiltDeg: 8,
      gyroDegPerSec: 12,
      gpsDriftKmh: 42,
      sustainSeconds: 0,
    },
  },
  slide_fall: {
    id: 'slide_fall',
    label: 'Slide/Fall',
    description: '4–7G lateral slide with >60° lean and <5°/s immobility sustained 10s.',
    input: {
      speedKmh: 48,
      impactG: 5.4,
      tiltDeg: 78,
      gyroDegPerSec: 1.8,
      gpsDriftKmh: 4,
      sustainSeconds: 10,
    },
  },
  high_speed_ejection: {
    id: 'high_speed_ejection',
    label: 'High-speed ejection',
    description: '>7G abrupt impact signature + post-crash immobility (<5°/s), even if upright.',
    input: {
      speedKmh: 76,
      impactG: 11.4,
      tiltDeg: 42,
      gyroDegPerSec: 1.2,
      gpsDriftKmh: 5,
      sustainSeconds: 10,
    },
  },
};

export function severityFromImpactG(impactG: number): SeverityLevel {
  if (impactG > 7) return 'Critical';
  if (impactG >= 4) return 'Moderate';
  return 'Low';
}

export function classifyCrash(input: TelemetryInput): CrashClassificationResult {
  const { impactG, tiltDeg, gyroDegPerSec, gpsDriftKmh, sustainSeconds } = input;
  const severity = severityFromImpactG(impactG);

  const inPathAGate = impactG >= 4 && impactG <= 7;
  const inPathBGate = impactG > 7;
  const tiltOver60 = tiltDeg > 60;
  const immobile = gyroDegPerSec < 5;
  const sustained10s = sustainSeconds >= 10;

  const trace: VerdictTraceStep[] = [
    {
      step: 1,
      label: 'IMU Impact Gate',
      condition: 'Path A: 4–7G | Path B: >7G',
      passed: inPathAGate || inPathBGate,
      detail: `${impactG.toFixed(1)}G (${
        inPathBGate ? 'Path B >7G' : inPathAGate ? 'Path A 4–7G' : 'below 4G threshold'
      })`,
    },
    {
      step: 2,
      label: 'GPS Drift Rejection',
      condition: 'Physical IMU required (GPS drift ignored)',
      passed: inPathAGate || inPathBGate,
      detail:
        gpsDriftKmh > 15 && !(inPathAGate || inPathBGate)
          ? `GPS drift ${gpsDriftKmh} km/h rejected without IMU impact`
          : `GPS drift ${gpsDriftKmh} km/h`,
    },
    {
      step: 3,
      label: 'Tilt Angle Check',
      condition: 'Path A requires tilt > 60° (Path B exempt)',
      passed: inPathBGate ? true : tiltOver60,
      detail: inPathBGate
        ? `${tiltDeg}° (Path B triggers even if tilt ≤ 60°)`
        : `${tiltDeg}° (${tiltOver60 ? '> 60° passed' : '≤ 60° failed'})`,
    },
    {
      step: 4,
      label: 'Post-Impact Immobility',
      condition: 'gyro < 5°/s',
      passed: immobile,
      detail: `${gyroDegPerSec.toFixed(1)}°/s (${immobile ? '< 5°/s immobile' : '≥ 5°/s active motion'})`,
    },
    {
      step: 5,
      label: 'Sustain / Dispatch Gate',
      condition: inPathBGate
        ? 'Path B: immediate alert'
        : 'Path A: sustained 10s -> 15s 85dB buzzer countdown',
      passed: inPathBGate ? immobile : inPathAGate && tiltOver60 && immobile && sustained10s,
      detail: inPathBGate
        ? immobile
          ? 'Immediate alert dispatched'
          : 'Blocked: active motion'
        : inPathAGate && tiltOver60 && immobile
          ? sustained10s
            ? '10s sustained -> 15s 85dB buzzer countdown'
            : `Sustained ${sustainSeconds}s (< 10s required)`
          : 'Gate not met',
    },
  ];

  // Path B: impact > 7G AND gyro < 5°/s -> immediate alert even if tilt <= 60°
  if (inPathBGate && immobile) {
    return {
      path: 'PATH_B',
      triggered: true,
      requiresBuzzerCountdown: false,
      severity,
      headline: 'PATH B: IMMEDIATE CRASH ALERT',
      reason: `abrupt high-G impact signature (${impactG.toFixed(1)}G > 7G) + immobility (${gyroDegPerSec.toFixed(1)}°/s < 5°/s); tilt ${tiltDeg}°`,
      sensorNote:
        'abrupt high-G impact signature + immobility (bike-mounted sensor; helmet BLE sensor = future work)',
      trace,
    };
  }

  // Path A: impact 4–7G AND tilt > 60° AND gyro < 5°/s sustained 10s
  if (inPathAGate && tiltOver60 && immobile && sustained10s) {
    return {
      path: 'PATH_A',
      triggered: true,
      requiresBuzzerCountdown: true,
      severity,
      headline: 'PATH A: 15s 85dB BUZZER COUNTDOWN',
      reason: `impact ${impactG.toFixed(1)}G (4–7G), tilt ${tiltDeg}° (>60°), gyro ${gyroDegPerSec.toFixed(1)}°/s (<5°/s) sustained ${sustainSeconds}s`,
      sensorNote:
        'Bike-mounted IMU sustained lean + immobility; handlebar "I\'m OK" cancel window active (15s).',
      trace,
    };
  }

  // Ignored — build an exact, human-readable reason
  let reason = '';
  if (gpsDriftKmh > 15 && impactG < 4) {
    reason = `flyover GPS drift: ${impactG.toFixed(1)}G, ${gpsDriftKmh} km/h GPS jump without physical impact`;
  } else if (impactG < 4) {
    reason = `pothole/bump: ${impactG.toFixed(1)}G (<4G), ${immobile ? 'immobile' : 'no immobility'}`;
  } else if (!immobile) {
    reason = `motion continues: ${impactG.toFixed(1)}G, gyro ${gyroDegPerSec.toFixed(1)}°/s (≥5°/s, no immobility)`;
  } else if (inPathAGate && !tiltOver60) {
    reason = `upright stop: ${impactG.toFixed(1)}G (4–7G), tilt ${tiltDeg}° (≤60°)`;
  } else if (inPathAGate && tiltOver60 && immobile && !sustained10s) {
    reason = `transient lean: ${impactG.toFixed(1)}G, tilt ${tiltDeg}°, sustained ${sustainSeconds}s (<10s)`;
  } else {
    reason = `thresholds not met (${impactG.toFixed(1)}G, ${tiltDeg}°, ${gyroDegPerSec.toFixed(1)}°/s)`;
  }

  return {
    path: 'IGNORED',
    triggered: false,
    requiresBuzzerCountdown: false,
    severity,
    headline: 'EVENT IGNORED — NO FALSE ALARM',
    reason,
    sensorNote: 'Zero flash bytes written. Normal riding continues.',
    trace,
  };
}

/**
 * Generates a deterministic 200Hz-style IMU waveform slice (40 samples across 200ms)
 * centered around the impact peak for visualization in Decision Lab.
 */
export function generateImuWaveform(input: TelemetryInput): ImuSample[] {
  const samples: ImuSample[] = [];
  const total = 40; // 200ms window at 5ms steps (200Hz)
  for (let i = 0; i < total; i++) {
    const tMs = (i - 14) * 5;
    // Gaussian-like impact spike around t=0
    const spike = Math.exp(-Math.pow(tMs / 18, 2));
    const accelG = Number((0.98 + (input.impactG - 0.98) * spike).toFixed(2));
    const gyro =
      tMs < 0
        ? Number((22 + Math.sin(i * 0.7) * 6).toFixed(1))
        : Number(
            (input.gyroDegPerSec + (45 - input.gyroDegPerSec) * Math.exp(-tMs / 25)).toFixed(1),
          );
    const tilt =
      tMs < 0
        ? Math.round(8 + (input.tiltDeg - 8) * 0.15)
        : Math.round(8 + (input.tiltDeg - 8) * Math.min(1, tMs / 65 + 0.15));
    const speedKmh =
      tMs < 0
        ? input.speedKmh
        : Math.max(0, Math.round(input.speedKmh * Math.exp(-tMs / 90)));

    samples.push({
      tMs,
      accelG,
      gyroDegPerSec: gyro,
      tiltDeg: tilt,
      speedKmh,
    });
  }
  return samples;
}
