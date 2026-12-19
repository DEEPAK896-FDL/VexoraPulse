from __future__ import annotations

import math

from app.models.schemas import GeofenceCheckResult, LatLng

EARTH_RADIUS_M = 6371000
BYSTANDER_GEOFENCE_RADIUS_M = 150


def haversine_distance_meters(a: LatLng, b: LatLng) -> int:
    d_lat = math.radians(b.lat - a.lat)
    d_lng = math.radians(b.lng - a.lng)
    lat1 = math.radians(a.lat)
    lat2 = math.radians(b.lat)

    sin_dlat = math.sin(d_lat / 2)
    sin_dlng = math.sin(d_lng / 2)
    h = sin_dlat * sin_dlat + math.cos(lat1) * math.cos(lat2) * sin_dlng * sin_dlng
    c = 2 * math.atan2(math.sqrt(h), math.sqrt(1 - h))
    return round(EARTH_RADIUS_M * c)


def check_bystander_geofence(
    bystander_coords: LatLng,
    crash_coords: LatLng,
    radius_meters: int = BYSTANDER_GEOFENCE_RADIUS_M,
) -> GeofenceCheckResult:
    dist = haversine_distance_meters(bystander_coords, crash_coords)
    allowed = dist <= radius_meters
    reason = (
        f"Verified within {radius_meters} m geofence ({dist} m from incident)."
        if allowed
        else f"Rejected: bystander pin is {dist} m away (outside {radius_meters} m anti-spam geofence)."
    )
    return GeofenceCheckResult(
        allowed=allowed,
        distanceMeters=dist,
        radiusMeters=radius_meters,
        reason=reason,
    )
