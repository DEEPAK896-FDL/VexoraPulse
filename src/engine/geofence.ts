import type { LatLng } from './types';

const EARTH_RADIUS_M = 6371000;

export const BYSTANDER_GEOFENCE_RADIUS_M = 150;

export function haversineDistanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_M * c);
}

export interface GeofenceCheckResult {
  allowed: boolean;
  distanceMeters: number;
  radiusMeters: number;
  reason: string;
}

export function checkBystanderGeofence(
  bystanderCoords: LatLng,
  crashCoords: LatLng,
  radiusMeters = BYSTANDER_GEOFENCE_RADIUS_M,
): GeofenceCheckResult {
  const distanceMeters = haversineDistanceMeters(bystanderCoords, crashCoords);
  const allowed = distanceMeters <= radiusMeters;

  return {
    allowed,
    distanceMeters,
    radiusMeters,
    reason: allowed
      ? `Verified within ${radiusMeters} m geofence (${distanceMeters} m from incident).`
      : `Rejected: bystander pin is ${distanceMeters} m away (outside ${radiusMeters} m anti-spam geofence).`,
  };
}
