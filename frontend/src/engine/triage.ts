import { haversineDistanceMeters } from './geofence';
import type { Hospital, LatLng, RankedHospital, SeverityLevel } from './types';

export const HEARTBEAT_TTL_SEC = 4 * 3600; // 14,400s (4 hours)

export function isHeartbeatExpired(heartbeatAgeSec: number): boolean {
  return heartbeatAgeSec >= HEARTBEAT_TTL_SEC;
}

export function formatHeartbeatTtl(heartbeatAgeSec: number): string {
  const remaining = Math.max(0, HEARTBEAT_TTL_SEC - heartbeatAgeSec);
  if (remaining === 0) return 'EXPIRED (>4h TTL)';
  const hours = Math.floor(remaining / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  return `${hours}h ${mins.toString().padStart(2, '0')}m TTL`;
}

export function rankHospitalsForCrash(
  hospitals: Hospital[],
  crashCoords: LatLng,
  severity: SeverityLevel,
): RankedHospital[] {
  const ranked: RankedHospital[] = hospitals.map((hospital) => {
    const distM = haversineDistanceMeters(crashCoords, hospital.coords);
    const distanceKm = Number((distM / 1000).toFixed(2));
    // Urban + highway blended ambulance speed ~36 km/h (~0.6 km/min) + 2 min handover prep
    const etaMin = Math.max(3, Math.round(distanceKm / 0.6 + 2));

    const exclusionReasons: string[] = [];

    if (hospital.divertOverride) {
      exclusionReasons.push('ER Divert/Full override active');
    }
    if (isHeartbeatExpired(hospital.heartbeatAgeSec)) {
      exclusionReasons.push('Stale heartbeat (>4h TTL auto-expired)');
    }
    if (severity === 'Critical') {
      if (hospital.icuBedsAvailable <= 0) {
        exclusionReasons.push('0 ICU beds available for Critical trauma');
      }
      if (!hospital.hasCT) {
        exclusionReasons.push('No CT scanner for Critical head/internal trauma');
      }
      if (!hospital.hasBloodBank) {
        exclusionReasons.push('No Blood Bank on-site for Critical hemorrhage');
      }
    } else if (severity === 'Moderate') {
      if (hospital.icuBedsAvailable <= 0 && hospital.tier === 'General ER') {
        exclusionReasons.push('General ER without ICU backup for Moderate crash');
      }
      if (!hospital.hasCT) {
        exclusionReasons.push('No CT scanner for Moderate trauma');
      }
    }

    const eligible = exclusionReasons.length === 0;

    // Lower score = better? No, let's make higher score = better (0-100 scale)
    let score = 0;
    const selectionReasons: string[] = [];
    if (eligible) {
      const distanceScore = Math.max(0, 45 - distanceKm * 3.5);
      const tierScore =
        hospital.tier === 'Level-1 Trauma' ? 30 : hospital.tier === 'Level-2 Trauma' ? 18 : 8;
      const bedScore = Math.min(15, hospital.icuBedsAvailable * 2.5);
      const freshnessScore = Math.max(0, 10 - (hospital.heartbeatAgeSec / HEARTBEAT_TTL_SEC) * 10);
      score = Number((distanceScore + tierScore + bedScore + freshnessScore).toFixed(1));

      selectionReasons.push(`${hospital.tier} capability`);
      selectionReasons.push(`${distanceKm} km (${etaMin} min ETA)`);
      selectionReasons.push(`${hospital.icuBedsAvailable} ICU beds, CT${hospital.hasBloodBank ? ' + Blood Bank' : ''}`);
      selectionReasons.push(`Freshness ${formatHeartbeatTtl(hospital.heartbeatAgeSec)}`);
    }

    return {
      hospital,
      distanceKm,
      etaMin,
      score,
      eligible,
      exclusionReasons,
      selectionReasons,
    };
  });

  // Sort eligible first (highest score), then excluded (shortest distance)
  return ranked.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (a.eligible && b.eligible) return b.score - a.score;
    return a.distanceKm - b.distanceKm;
  });
}
