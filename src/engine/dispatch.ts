import { haversineDistanceMeters } from './geofence';
import type { Ambulance, DispatchStatus, LatLng, SeverityLevel } from './types';

export function selectNearestAmbulance(
  ambulances: Ambulance[],
  crashCoords: LatLng,
  severity: SeverityLevel,
): { ambulance: Ambulance; distanceKm: number; etaToSceneMin: number } | null {
  if (ambulances.length === 0) return null;

  const sorted = [...ambulances].sort((a, b) => {
    const distA = haversineDistanceMeters(a.coords, crashCoords);
    const distB = haversineDistanceMeters(b.coords, crashCoords);
    // Prefer ALS for Critical if within 2 km of BLS
    const alsBonusA = severity === 'Critical' && a.type === 'ALS' ? -2000 : 0;
    const alsBonusB = severity === 'Critical' && b.type === 'ALS' ? -2000 : 0;
    return distA + alsBonusA - (distB + alsBonusB);
  });

  const best = sorted[0];
  const distanceKm = Number((haversineDistanceMeters(best.coords, crashCoords) / 1000).toFixed(2));
  const etaToSceneMin = Math.max(2, Math.round(distanceKm / 0.6 + 1));
  return { ambulance: best, distanceKm, etaToSceneMin };
}

export function interpolateLatLng(from: LatLng, to: LatLng, t: number): LatLng {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    lat: from.lat + (to.lat - from.lat) * clamped,
    lng: from.lng + (to.lng - from.lng) * clamped,
  };
}

export const DISPATCH_STEPS: { status: DispatchStatus; label: string }[] = [
  { status: 'dispatched', label: 'Dispatched' },
  { status: 'en_route', label: 'En Route' },
  { status: 'on_scene', label: 'On Scene' },
  { status: 'to_hospital', label: 'To Hospital' },
  { status: 'arrived', label: 'Arrived at ER' },
];
