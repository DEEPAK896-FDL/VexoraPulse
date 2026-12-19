-- VexoraPulse Illustrative Seed Data (FICTIONAL hospitals & ambulances)
-- All records are clearly marked illustrative for hackathon simulation.

INSERT INTO hospitals (id, city, name, tier, location, is_illustrative) VALUES
  ('cbe-east-trauma', 'coimbatore', 'East Corridor Trauma Center (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(77.0398 11.0385)'), TRUE),
  ('cbe-peelamedu-er', 'coimbatore', 'Noyyal Valley Medical ER (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(77.0073 11.0221)'), TRUE),
  ('cbe-central-er', 'coimbatore', 'South Ring Trauma Institute (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(76.9698 10.9956)'), TRUE),
  ('cbe-west-ortho', 'coimbatore', 'West Bypass Ortho & Trauma (Illustrative)', 'Level-2 Trauma', ST_GeogFromText('SRID=4326;POINT(76.9512 11.0195)'), TRUE),
  ('cbe-clinic', 'coimbatore', 'Singanallur Urban Clinic (Illustrative)', 'General ER', ST_GeogFromText('SRID=4326;POINT(77.0185 10.9998)'), TRUE),
  ('maa-north-trauma', 'chennai', 'Marina Central Trauma Hospital (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(80.2762 13.0815)'), TRUE),
  ('maa-adyar-er', 'chennai', 'Adyar River Trauma Institute (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(80.2516 13.0632)'), TRUE),
  ('ixm-vaigai-trauma', 'madurai', 'Vaigai North Trauma Center (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(78.1355 9.9284)'), TRUE),
  ('trz-delta-trauma', 'trichy', 'Kaveri Delta Trauma Center (Illustrative)', 'Level-1 Trauma', ST_GeogFromText('SRID=4326;POINT(78.6789 10.8125)'), TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO hospital_status (hospital_id, icu_beds, has_ct, has_blood_bank, last_heartbeat, diverted) VALUES
  ('cbe-east-trauma', 6, TRUE, TRUE, NOW() - INTERVAL '7 minutes', FALSE),
  ('cbe-peelamedu-er', 4, TRUE, TRUE, NOW() - INTERVAL '15 minutes', FALSE),
  ('cbe-central-er', 2, TRUE, TRUE, NOW() - INTERVAL '30 minutes', FALSE),
  ('cbe-west-ortho', 3, TRUE, FALSE, NOW() - INTERVAL '10 minutes', FALSE),
  ('cbe-clinic', 0, FALSE, FALSE, NOW() - INTERVAL '5 minutes', FALSE),
  ('maa-north-trauma', 8, TRUE, TRUE, NOW() - INTERVAL '10 minutes', FALSE),
  ('maa-adyar-er', 5, TRUE, TRUE, NOW() - INTERVAL '5 minutes', FALSE),
  ('ixm-vaigai-trauma', 7, TRUE, TRUE, NOW() - INTERVAL '8 minutes', FALSE),
  ('trz-delta-trauma', 6, TRUE, TRUE, NOW() - INTERVAL '6 minutes', FALSE)
ON CONFLICT (hospital_id) DO NOTHING;

INSERT INTO ambulances (id, callsign, city, unit_type, location, is_illustrative) VALUES
  ('amb-cbe-1', 'SIM-AMB-CBE-01', 'coimbatore', 'ALS', ST_GeogFromText('SRID=4326;POINT(76.9685 11.0132)'), TRUE),
  ('amb-cbe-2', 'SIM-AMB-CBE-02', 'coimbatore', 'BLS', ST_GeogFromText('SRID=4326;POINT(77.0120 11.0360)'), TRUE),
  ('amb-maa-1', 'SIM-AMB-MAA-01', 'chennai', 'ALS', ST_GeogFromText('SRID=4326;POINT(80.2282 13.0188)'), TRUE),
  ('amb-ixm-1', 'SIM-AMB-IXM-01', 'madurai', 'ALS', ST_GeogFromText('SRID=4326;POINT(78.1372 9.9315)'), TRUE),
  ('amb-trz-1', 'SIM-AMB-TRZ-01', 'trichy', 'ALS', ST_GeogFromText('SRID=4326;POINT(78.6930 10.8090)'), TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO corridor_aggregates (id, city, corridor_name, location, incidents_90d, avg_impact_g, median_response_min, risk_score, primary_hazard) VALUES
  ('cor-cbe-1', 'coimbatore', 'Avinashi Rd – Peelamedu Flyover Stretch', ST_GeogFromText('SRID=4326;POINT(76.9825 11.0246)'), 19, 7.4, 11.2, 88, 'High-speed merge & night glare'),
  ('cor-maa-1', 'chennai', 'GST Rd – Kathipara Cloverleaf', ST_GeogFromText('SRID=4326;POINT(80.2206 13.0068)'), 26, 7.9, 12.6, 92, 'Multi-ramp weaving & blind merge'),
  ('cor-ixm-1', 'madurai', 'Ring Rd – Mattuthavani Interchange', ST_GeogFromText('SRID=4326;POINT(78.1492 9.9388)'), 16, 7.6, 10.9, 85, 'Unlit highway median breaks'),
  ('cor-trz-1', 'trichy', 'NH-83 – Mannarpuram Flyover', ST_GeogFromText('SRID=4326;POINT(78.6856 10.8054)'), 14, 7.2, 10.4, 80, 'Flyover curve & sudden congestion')
ON CONFLICT (id) DO NOTHING;
