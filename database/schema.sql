-- VexoraPulse PostgreSQL + PostGIS Schema
-- Requires PostGIS extension for spherical geography distance & GIST spatial indexing.

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Seeded / partner trauma hospitals (geography Point in WGS84 / SRID 4326)
CREATE TABLE IF NOT EXISTS hospitals (
  id TEXT PRIMARY KEY,
  city TEXT NOT NULL CHECK (city IN ('chennai', 'coimbatore', 'madurai', 'trichy')),
  name TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('Level-1 Trauma', 'Level-2 Trauma', 'General ER')),
  location GEOGRAPHY(Point, 4326) NOT NULL,
  is_illustrative BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE hospitals IS 'Trauma & emergency hospitals with WGS84 geography coordinates.';

-- 2. Live hospital capacity & 4-hour heartbeat TTL state
CREATE TABLE IF NOT EXISTS hospital_status (
  hospital_id TEXT PRIMARY KEY REFERENCES hospitals(id) ON DELETE CASCADE,
  icu_beds INTEGER NOT NULL CHECK (icu_beds >= 0),
  has_ct BOOLEAN NOT NULL DEFAULT FALSE,
  has_blood_bank BOOLEAN NOT NULL DEFAULT FALSE,
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diverted BOOLEAN NOT NULL DEFAULT FALSE
);

COMMENT ON TABLE hospital_status IS 'Live ER capacity; rows with last_heartbeat older than 4 hours auto-expire during triage.';

-- 3. Ambulances (ALS / BLS)
CREATE TABLE IF NOT EXISTS ambulances (
  id TEXT PRIMARY KEY,
  callsign TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL CHECK (city IN ('chennai', 'coimbatore', 'madurai', 'trichy')),
  unit_type TEXT NOT NULL CHECK (unit_type IN ('ALS', 'BLS')),
  location GEOGRAPHY(Point, 4326) NOT NULL,
  is_illustrative BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. Crash incidents
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bike_id TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('chennai', 'coimbatore', 'madurai', 'trichy')),
  severity TEXT NOT NULL CHECK (severity IN ('Low', 'Moderate', 'Critical')),
  impact_g NUMERIC(5,2) NOT NULL CHECK (impact_g >= 0),
  crash_path TEXT NOT NULL CHECK (crash_path IN ('PATH_A', 'PATH_B', 'IGNORED')),
  location GEOGRAPHY(Point, 4326) NOT NULL,
  status TEXT NOT NULL DEFAULT 'detected',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Incident lifecycle events (4G ingest, SMS fallback, triage, dispatch timeline)
CREATE TABLE IF NOT EXISTS incident_events (
  id BIGSERIAL PRIMARY KEY,
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,
  channel TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Geofenced bystander corroboration reports (150 m anti-spam radius)
CREATE TABLE IF NOT EXISTS bystander_reports (
  id BIGSERIAL PRIMARY KEY,
  incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  distance_m INTEGER NOT NULL CHECK (distance_m >= 0),
  accepted BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Anonymized corridor black-spot aggregates (zero PII)
CREATE TABLE IF NOT EXISTS corridor_aggregates (
  id TEXT PRIMARY KEY,
  city TEXT NOT NULL CHECK (city IN ('chennai', 'coimbatore', 'madurai', 'trichy')),
  corridor_name TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  incidents_90d INTEGER NOT NULL CHECK (incidents_90d >= 0),
  avg_impact_g NUMERIC(4,2) NOT NULL,
  median_response_min NUMERIC(5,2) NOT NULL,
  risk_score INTEGER NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
  primary_hazard TEXT NOT NULL
);

-- Spatial GIST Indexes
CREATE INDEX IF NOT EXISTS idx_hospitals_location_gist ON hospitals USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_ambulances_location_gist ON ambulances USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_incidents_location_gist ON incidents USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_bystander_location_gist ON bystander_reports USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_corridors_location_gist ON corridor_aggregates USING GIST (location);
