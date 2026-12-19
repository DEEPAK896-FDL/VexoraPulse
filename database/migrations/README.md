# Database Setup & Migrations Notes

## Schema Application Order
1. Apply `database/schema.sql` (creates `postgis` extension, tables, constraints, and GIST spatial indexes).
2. Apply `database/seed.sql` (inserts fictional illustrative hospitals, ambulances, and corridor aggregates).
3. For Supabase Auth onboarding, apply `database/supabase/profiles.sql` in the Supabase SQL Editor.

## Example PostGIS Nearest-Hospital Query (Critical Trauma, 4h Heartbeat TTL)

```sql
SELECT
  h.id,
  h.name,
  h.tier,
  ROUND((ST_Distance(h.location, ST_GeogFromText('SRID=4326;POINT(76.9825 11.0246)')) / 1000.0)::numeric, 2) AS distance_km,
  s.icu_beds
FROM hospitals h
JOIN hospital_status s ON s.hospital_id = h.id
WHERE h.city = 'coimbatore'
  AND s.diverted = FALSE
  AND s.last_heartbeat > NOW() - INTERVAL '4 hours'
  AND s.icu_beds > 0
  AND s.has_ct = TRUE
  AND s.has_blood_bank = TRUE
ORDER BY distance_km ASC
LIMIT 5;
```
