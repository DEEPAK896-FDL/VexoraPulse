import type { BlackBoxSample, BlackBoxState, TelemetryInput } from './types';

/**
 * Generates a 15-second pre-crash ring buffer (-15s to 0s).
 * During normal riding, RAM overwrites continuously and 0 bytes are written to flash.
 * On crash trigger, the 15s RAM buffer is frozen, dumped to flash, and queued for transmission.
 */
export function buildBlackBoxSamples(
  input: TelemetryInput,
  phaseShiftSec = 0,
): BlackBoxSample[] {
  const samples: BlackBoxSample[] = [];
  const baseSpeed = Math.max(15, input.speedKmh);

  for (let sec = -15; sec <= 0; sec++) {
    const idx = sec + 15;
    if (sec <= -3) {
      // Normal cruising with mild speed modulation
      const wave = Math.sin((idx + phaseShiftSec) * 0.65) * 2.5;
      samples.push({
        offsetSec: sec,
        speedKmh: Number(Math.max(0, baseSpeed + wave).toFixed(1)),
        brakingG: Number((0.05 + Math.abs(Math.cos((idx + phaseShiftSec) * 0.5)) * 0.08).toFixed(2)),
        impactG: Number((1.0 + Math.sin((idx + phaseShiftSec) * 0.9) * 0.08).toFixed(2)),
        tiltDeg: Math.round(4 + Math.sin((idx + phaseShiftSec) * 0.4) * 3),
        vectorAngleDeg: 0,
      });
    } else if (sec < 0) {
      // Hard emergency braking -2s to -1s
      const brakeFactor = (sec + 3) / 3;
      const speed = baseSpeed * (1 - 0.55 * brakeFactor);
      samples.push({
        offsetSec: sec,
        speedKmh: Number(Math.max(0, speed).toFixed(1)),
        brakingG: Number((0.55 + 0.35 * brakeFactor).toFixed(2)),
        impactG: Number((1.2 + 0.6 * brakeFactor).toFixed(2)),
        tiltDeg: Math.round(10 + (input.tiltDeg - 10) * 0.35 * brakeFactor),
        vectorAngleDeg: Math.round(180 + brakeFactor * 15),
      });
    } else {
      // t = 0s impact event
      samples.push({
        offsetSec: 0,
        speedKmh: 0,
        brakingG: 0.95,
        impactG: Number(input.impactG.toFixed(2)),
        tiltDeg: Math.round(input.tiltDeg),
        vectorAngleDeg: Math.round(215 + (input.tiltDeg % 45)),
      });
    }
  }
  return samples;
}

export function createInitialBlackBoxState(input: TelemetryInput): BlackBoxState {
  return {
    bufferWindowSec: 15,
    tripsLogged: 0,
    flashBytesWrittenNormal: 0,
    frozen: false,
    dumpedToFlash: false,
    flashDumpBytes: 0,
    queuedForTransmission: false,
    samples: buildBlackBoxSamples(input, 0),
    scrubberIndex: 15,
  };
}

export function freezeAndDumpBlackBox(input: TelemetryInput): BlackBoxState {
  const samples = buildBlackBoxSamples(input, 0);
  // 15s * 200Hz * ~14 bytes compressed IMU+GNSS frame = ~42,000 bytes (~41 KB)
  const flashDumpBytes = 42000;
  return {
    bufferWindowSec: 15,
    tripsLogged: 0,
    flashBytesWrittenNormal: 0,
    frozen: true,
    dumpedToFlash: true,
    flashDumpBytes,
    queuedForTransmission: true,
    samples,
    scrubberIndex: samples.length - 1,
  };
}
