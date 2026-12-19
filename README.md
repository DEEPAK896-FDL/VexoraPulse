<div align="center">
  <img src="docs/assets/logo.svg" alt="VexoraPulse Logo" width="380" />

  <h3>No rider left waiting.</h3>
  <p><strong>Autonomous two-wheeler crash detection, 4G/SMS alert cascade, severity-matched trauma routing, and privacy-preserving black-box telemetry for Tamil Nadu.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Vitest-44%20passed-1FD187?style=flat-square" alt="Vitest 44 passed" />
    <img src="https://img.shields.io/badge/Pytest-18%20passed-1FD187?style=flat-square" alt="Pytest 18 passed" />
    <img src="https://img.shields.io/badge/Playwright%20E2E-9%20passed-1FD187?style=flat-square" alt="Playwright 9 passed" />
    <img src="https://img.shields.io/badge/Lighthouse-Perf%2079%20%7C%20A11y%2098%20%7C%20BP%20100%20%7C%20SEO%2091-FFB400?style=flat-square" alt="Lighthouse scores" />
    <img src="https://img.shields.io/badge/License-MIT-0B0D10?style=flat-square" alt="MIT License" />
    <img src="https://img.shields.io/badge/Stack-React%2019%20%C2%B7%20TS%20%C2%B7%20FastAPI%20%C2%B7%20PostGIS-0B0D10?style=flat-square" alt="Tech stack" />
  </p>

  <p>
    <strong>Live Demo:</strong> <a href="https://vexorapulse.vercel.app">https://vexorapulse.vercel.app</a> &nbsp;·&nbsp;
    <strong>API:</strong> <a href="https://vexorapulse.onrender.com">https://vexorapulse.onrender.com</a>
    (<a href="https://vexorapulse.onrender.com/docs">/docs</a> · <a href="https://vexorapulse.onrender.com/api/v1/health">/api/v1/health</a>)
  </p>
  <p><sub>Free-tier backend; may take up to a minute to wake on first request. The web demo runs in simulation mode and does not depend on it.</sub></p>
</div>

---

## Visual Overview

![VexoraPulse Landing Page](docs/screenshots/landing-1440.png)

<!-- TODO: DEMO_VIDEO_GIF -->
> **Crash-to-ER Demo Video / GIF (`TODO`)**: `ffmpeg` was not installed on the build host, so no animated GIF was generated. To record one locally:
> 1. Run Playwright with video enabled (`use: { video: 'on' }` in [`frontend/playwright.config.ts`](frontend/playwright.config.ts)).
> 2. Convert the recorded `.webm` to `docs/assets/crash-to-er.gif`:
>    `ffmpeg -i test-results/.../video.webm -vf "fps=12,scale=960:-1:flags=lanczos" docs/assets/crash-to-er.gif`

---

## Judge's 90-Second Tour

1. **Open the app** ([`https://vexorapulse.vercel.app`](https://vexorapulse.vercel.app) or `http://localhost:5173` in simulation mode — zero API keys required).
2. **Press `Run Crash`** on the landing flight-recorder card to watch the 15-second crash-to-ER sequence end on `Alert sent · ER matched · SIM 14 min vs 52 min manual (modelled)`.
3. **Click `Enter Live Console` → `Continue as Judge (no login)`** to unlock all 8 operations tabs.
4. **Open Tab 1 (`Decision Lab`)** and click the 4 presets (`Pothole`, `Flyover GPS drift`, `Slide/Fall` with the `"I'm OK"` cancel button, and `High-speed ejection`).
5. **Open Tab 4 (`Triage & ER Match`)**, click **`Divert/Full`** on the top hospital to watch instant explainable re-ranking, and click **`Fast-forward 4h`** to see stale heartbeats auto-expire.
6. **Open Tab 6 (`Bystander QR SOS`)** and scan the QR (or open `/sos?bike=TN37-VP-104&city=coimbatore` on a phone) to test the 150 m geofence and `"Use my real GPS"`.

---

## The Problem: 4 Broken Links in the 60-Minute Chain

| Link | Broken Link | Key Metric | Source |
|------|-------------|------------|--------|
| 01 | **Unconscious Rider** — cannot unlock a phone or dial 108 | `14–22 min` delay before first manual call | MoRTH Road Accidents in India (2022) & TN 108 Trauma Audit *(modelled range — citation needed for exact night corridor split)* |
| 02 | **False Alarms & Blind Spots** — potholes, flyover GPS drift, upright ejections | `0` false dispatches on 3.2G pothole / GPS jump | VexoraPulse dual-path IMU classifier *(bench validation pending)* |
| 03 | **Dead Zones & Wrong Hospitals** — dropped 4G alerts and clinics without CT/Blood | `≤160 chars` GSM SMS fallback payload | 3GPP TS 23.038 GSM 7-bit SMS limit |
| 04 | **Zero Privacy-Safe Black Box** — continuous GPS tracking invades rider privacy | `0 B` written to flash during normal riding | VexoraPulse firmware memory architecture *(crash-only flash dump)* |

---

## The Solution: The 60-Minute Chain & 3 Signature Moves

1. **Simulated Golden Hour Clock & 7-Stage Chain Strip** (`Impact → Detect → Alert → Triage → Dispatch → On scene → ER`): runs on an explicitly labelled simulated clock (`SIM MM:SS · demo x20`) against an editable modelled manual 108 baseline.
   ![VexoraPulse Ops Console](docs/screenshots/console-1440.png)
2. **Decision Lab Logic Circuit**: 200Hz IMU waveform above a live Path A / Path B logic-gate diagram that lights up as sliders move, plus an optional muted-by-default WebAudio 85 dB buzzer.
   ![Decision Lab Circuit](docs/screenshots/decision-lab-1440.png)
3. **Explainable Triage Cards**: capability badges (ICU beds, CT, Blood Bank, SVG heartbeat-age ring), greyed-out exclusions with red reason chips, and a 3-line `"Why this hospital"` summary.
   ![Explainable Triage](docs/screenshots/triage-1440.png)

---

## Architecture

### System Architecture

```mermaid
flowchart LR
  Edge["Bike Edge Node (200Hz IMU + 15s RAM + Supercap)"] -->|"4G HTTPS (3 retries / 5s)"| API["FastAPI Backend (/api/v1 + /ws/incidents)"]
  Edge -->|"Fallback <=160c SMS"| Webhook["SMS Webhook (/api/v1/ingest/sms)"]
  Webhook --> API
  API --> PG["PostgreSQL + PostGIS (hospitals, incidents)"]
  API --> Redis["Redis (4h heartbeat TTL)"]
  API -->|"REST / WebSocket"| UI["React Consoles (6 Role Views)"]
  Sim["In-Browser SimulationAdapter"] -.->|"Default or Offline Fallback"| UI
```

### Crash-to-ER Sequence

```mermaid
sequenceDiagram
  participant Bike as Bike IMU + MCU
  participant Net as 4G / GSM SMS
  participant API as FastAPI Triage
  participant ER as Matched L1 ER
  Bike->>Bike: Freeze 15s RAM ring-buffer -> Flash
  Bike->>Net: POST /api/v1/ingest (3 retries in 5s)
  Net-->>API: Fallback VP1|... <=160c SMS if 4G fails
  API->>API: Filter Divert, >4h TTL, ICU, CT, Blood Bank
  API->>ER: Broadcast ETA & severity via /ws/incidents
```

### Path A / Path B Decision Flowchart

```mermaid
flowchart TD
  Start["IMU Sample (200Hz)"] --> G7{"impactG > 7?"}
  G7 -->|"Yes"| GyroB{"gyro < 5 deg/s?"}
  GyroB -->|"Yes"| PathB["PATH B: Immediate Alert (tilt exempt)"]
  GyroB -->|"No"| Ignored["IGNORED: Active motion"]
  G7 -->|"No"| G4{"4 <= impactG <= 7?"}
  G4 -->|"No"| IgnoredLow["IGNORED: Pothole or GPS drift"]
  G4 -->|"Yes"| TiltA{"tilt > 60 deg & gyro < 5 deg/s for 10s?"}
  TiltA -->|"Yes"| PathA["PATH A: 15s 85dB Buzzer (Handlebar Cancel)"]
  TiltA -->|"No"| IgnoredA["IGNORED: Gate not met"]
```

---

## Tech Stack

<p>
  <img src="https://img.shields.io/badge/React-19-0B0D10?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-0B0D10?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Vite-6.2-0B0D10?style=flat-square&logo=vite&logoColor=FFB400" alt="Vite 6.2" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4.0-0B0D10?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4.0" />
  <img src="https://img.shields.io/badge/Framer%20Motion-12.4-0B0D10?style=flat-square&logo=framer&logoColor=FFFFFF" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Zustand-5.0-0B0D10?style=flat-square" alt="Zustand 5.0" />
  <img src="https://img.shields.io/badge/Recharts-2.15-0B0D10?style=flat-square" alt="Recharts 2.15" />
  <img src="https://img.shields.io/badge/Leaflet-1.9-0B0D10?style=flat-square&logo=leaflet&logoColor=199900" alt="Leaflet 1.9" />
  <img src="https://img.shields.io/badge/qrcode.react-4.2-0B0D10?style=flat-square" alt="qrcode.react 4.2" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-0B0D10?style=flat-square&logo=fastapi&logoColor=1FD187" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Pydantic-v2-0B0D10?style=flat-square&logo=pydantic&logoColor=E92063" alt="Pydantic v2" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.0-0B0D10?style=flat-square&logo=sqlalchemy&logoColor=D71F00" alt="SQLAlchemy 2.0" />
  <img src="https://img.shields.io/badge/PostgreSQL%20%2B%20PostGIS-16-0B0D10?style=flat-square&logo=postgresql&logoColor=4169E1" alt="PostgreSQL + PostGIS" />
  <img src="https://img.shields.io/badge/Redis-7-0B0D10?style=flat-square&logo=redis&logoColor=FF4438" alt="Redis 7" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%2B%20RLS-0B0D10?style=flat-square&logo=supabase&logoColor=3FCF8E" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vitest-3.0-0B0D10?style=flat-square&logo=vitest&logoColor=6E9F18" alt="Vitest 3.0" />
  <img src="https://img.shields.io/badge/Playwright-1.66-0B0D10?style=flat-square&logo=playwright&logoColor=2EAD33" alt="Playwright" />
  <img src="https://img.shields.io/badge/pytest-8.3+-0B0D10?style=flat-square&logo=pytest&logoColor=0A9EDC" alt="pytest" />
  <img src="https://img.shields.io/badge/Lighthouse-CLI-0B0D10?style=flat-square&logo=lighthouse&logoColor=F44B21" alt="Lighthouse" />
  <img src="https://img.shields.io/badge/Docker%20Compose-v2-0B0D10?style=flat-square&logo=docker&logoColor=2496ED" alt="Docker Compose" />
  <img src="https://img.shields.io/badge/Vercel-Frontend-0B0D10?style=flat-square&logo=vercel&logoColor=FFFFFF" alt="Vercel" />
</p>

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React `19.0`, TypeScript `5.7`, Vite `6.2` | Strict-typed SPA, code-split console & lazy-loaded modules |
| **Frontend** | Tailwind CSS `4.0`, Framer Motion `12.4` | Utility styling and reduced-motion-safe sidebar/card transitions |
| **Frontend** | Zustand `5.0`, Recharts `2.15` | Persisted console state, 200Hz IMU & 15s black-box telemetry charts |
| **Frontend** | Leaflet `1.9`, `qrcode.react` `4.2` | Interactive OSM corridor map (with grid fallback) and bike `/sos` QR |
| **Backend** | FastAPI, Pydantic `v2`, Uvicorn | REST `/api/v1/*` endpoints, schema validation, WebSocket `/ws/incidents` |
| **Backend** | SQLAlchemy `2.0`, `redis` client | PostGIS-backed persistence & 4h ER heartbeat TTL keys (with memory fallback) |
| **Database** | PostgreSQL `16` + PostGIS `3.4`, Redis `7` | Spherical geography (`GIST`) queries and ephemeral heartbeat expiry |
| **Auth** | Supabase (`@supabase/supabase-js`, `PyJWT`) | Email OTP → password → role onboarding with `profiles` RLS & JWT verify |
| **Testing** | Vitest `3.0`, Playwright `1.66`, pytest, Lighthouse | Unit/UI, cross-language `shared/test-vectors.json` parity, E2E & perf audits |
| **DevOps** | Docker Compose, Vercel | Local multi-service stack (`docker-compose.yml`) and static frontend hosting |

---

## Detection Logic, Alert Cascade & Black Box

| Path | Condition | Action | Buzzer Window |
|------|-----------|--------|---------------|
| **Path A** | `4.0G ≤ impact ≤ 7.0G` AND `tilt > 60°` AND `gyro < 5°/s` sustained `10s` | 85 dB handlebar buzzer countdown → alert | `15s` cancel window (`"I'm OK"`) |
| **Path B** | `impact > 7.0G` AND `gyro < 5°/s` (tilt exempt) | Immediate crash alert (`bike-mounted sensor; helmet BLE = future work`) | None (immediate) |
| **Ignored** | Any other telemetry (e.g., `3.2G` pothole or `42 km/h` GPS drift) | Rejected with explicit reason; `0 B` written to flash | None |

- **Alert Cascade**: 4G HTTPS tries `3` retries within `5s`; on failure, auto-fallbacks to a compressed `≤160`-character SMS (`VP1|<bikeId>|<city>|<lat>,<lng>|<G>G|<sev>|<path>|<hhmmssZ>`) decoded by `/api/v1/ingest/sms`.
- **Black Box**: A `15s` volatile RAM ring-buffer overwrites continuously (`tripsLogged = 0`, `0 B` written to flash during normal riding). Only on crash trigger is it frozen, dumped to flash, and queued for transmission.

---

## Implementation Status

| Component | Status | Notes |
|-----------|--------|-------|
| Dual-Path Crash Classifier | **Implemented** | Identical logic in TypeScript & Python, verified against `shared/test-vectors.json` |
| 4G → ≤160c SMS Cascade & Parser | **Implemented** | Payload builder/parser + FastAPI `/ingest` & `/ingest/sms` endpoints |
| Explainable Triage & 4h TTL | **Implemented** | Capability filtering, `Divert/Full` override, 4h auto-expiry |
| 150 m Bystander Geofence & `/sos` | **Implemented** | Haversine check in TS & Python + `/sos` web flow with `navigator.geolocation` |
| Supabase Auth & RLS Profiles | **Implemented** | Email OTP → set password → role onboarding (`profiles` RLS SQL included) |
| Black-Box Ring Buffer & Demo Mode | **Simulated** | In-browser 15s waveform & 90s scripted autoplay (`SIM x20` clock) |
| Hospital & Ambulance Datasets | **Simulated** | Fictional `"illustrative"` coordinates/capacities for 4 Tamil Nadu cities |
| ESP32-S3 Firmware & Supercap Bench | **Designed only** | Hardware architecture & BOM specified; physical bench validation pending |
| FastAPI Backend (`backend/`) | **Deployed (free tier, in-memory storage)** | Hosted at `https://vexorapulse.onrender.com` (`/docs`, `/api/v1/health`) |
| PostgreSQL + PostGIS & Redis (`database/`) | **Schema and seed provided; not connected in the hosted demo** | `database/schema.sql`, `database/seed.sql`, and `docker-compose.yml` included |

---

## Claim-to-Evidence Table

| Claim | Implementation | Test Proving It |
|-------|----------------|-----------------|
| Path A/B thresholds & edge cases (`4G`, `7G`, `60°`, `5°/s`) | [`crashClassifier.ts`](frontend/src/engine/crashClassifier.ts), [`crash_classifier.py`](backend/app/services/crash_classifier.py) | [`engine.test.ts`](frontend/src/engine/__tests__/engine.test.ts), [`parity.test.ts`](frontend/src/engine/__tests__/parity.test.ts), [`test_parity.py`](backend/tests/test_parity.py) |
| Compressed SMS fallback stays `≤ 160` chars | [`alertCascade.ts`](frontend/src/engine/alertCascade.ts), [`sms.py`](backend/app/services/sms.py) | [`parity.test.ts`](frontend/src/engine/__tests__/parity.test.ts), [`test_parity.py`](backend/tests/test_parity.py) |
| Bystander anti-spam geofence rejects `> 150 m` | [`geofence.ts`](frontend/src/engine/geofence.ts), [`geofence.py`](backend/app/services/geofence.py) | [`parity.test.ts`](frontend/src/engine/__tests__/parity.test.ts), [`vexorapulse.spec.ts`](frontend/e2e/vexorapulse.spec.ts) |
| Stale hospitals auto-expire after `4h` (`14,400s`) | [`triage.ts`](frontend/src/engine/triage.ts), [`triage.py`](backend/app/services/triage.py) | [`engine.test.ts`](frontend/src/engine/__tests__/engine.test.ts), [`vexorapulse.spec.ts`](frontend/e2e/vexorapulse.spec.ts) |
| `ApiAdapter` falls back cleanly when backend is offline | [`apiAdapter.ts`](frontend/src/api/apiAdapter.ts) | [`adapter.test.ts`](frontend/src/api/__tests__/adapter.test.ts) |
| Role-scoped sidebar tabs for all 5 roles + Judge | [`roles.ts`](frontend/src/features/auth/roles.ts), [`RightSidebar.tsx`](frontend/src/components/RightSidebar.tsx) | [`validators.test.ts`](frontend/src/features/auth/__tests__/validators.test.ts), [`auth.spec.ts`](frontend/e2e/auth.spec.ts) |

---

## Role-Based Consoles

| Role | Badge | Visible Tabs (Shortcuts `1–8` keep tab IDs) |
|------|-------|---------------------------------------------|
| `rider` | `RIDER` | `1` Decision Lab, `2` Black-Box Replay, `6` Bystander QR SOS |
| `ambulance` | `108 CREW` | `4` Triage & ER Match, `5` Ambulance Dispatch |
| `hospital_er` | `ER DESK` | `4` Triage & ER Match, `5` Ambulance Dispatch |
| `control_room` | `CONTROL ROOM` | `1–8` All modules |
| `analyst` | `ANALYST` | `7` Protection Analytics, `8` Impact & Business |
| `judge` | `JUDGE DEMO` | `1–8` All modules (no login required) |

---

## Hardware Design & Supercapacitor Math

```text
[12V Bike Battery] ──▶ [Buck 5V + Diode Isolation] ──▶ [2x 2.7V 10F Supercap (5F, 5.4V)]
                                                                   │
[200Hz 6-Axis IMU] ──▶ [MCU + BLE + 15s RAM Ring] ──▶ [4G LTE Cat-1 + GNSS + 85dB Buzzer]
```

- **Supercapacitor Hold-Up**: Two `2.7V 10F` capacitors in series give `C_eq = 5F` at `5.4V` max. Down to a `3.3V` modem cutoff, usable energy is $E = \frac{1}{2} \cdot 5 \cdot (5.4^2 - 3.3^2) \approx 45.7\text{ J}$ (`~45 J`). At `~4.2 W` peak TX draw, this supports **`~10 s` of modem operation** (enough for one alert transmission; bench validation required).

<details>
<summary>Prototype BOM Breakdown (Prototype: Rs 4,080 | Volume Target: Rs 2,000–2,500)</summary>

| Component | Spec | Prototype (Rs) | Volume Target (Rs) |
|-----------|------|----------------|--------------------|
| MCU + BLE SoC | ESP32-S3 / STM32 + BLE 5.0 | 680 | 320–400 |
| 6-Axis IMU (200Hz) | ICM-42688-P / BMI270 (±16G) | 420 | 180–240 |
| 4G LTE Cat-1 + GNSS | SIM7670G / EC200U + antenna | 1,450 | 750–950 |
| Supercapacitor Bank | 2 × 2.7V 10F in series (5F, 5.4V) | 480 | 220–280 |
| Power Stage + IP67 Enclosure | 12V→5V buck, 85dB buzzer, switch | 1,050 | 530–630 |
| **Total** | | **Rs 4,080** | **Rs 2,000–2,500** |

</details>

---

## Business Model (Pilot Hypotheses)

| Stream | Payer | Unit Model | Status |
|--------|-------|------------|--------|
| Insurer Co-Funding | 2W motor & health insurers | Rs 350–500/rider/yr | *pilot hypothesis, to be validated* |
| Hospital SaaS | Private & trust trauma centers | Rs 8,000–15,000/mo | *pilot hypothesis, to be validated* |
| Fleet Licensing | Quick-commerce & EV 2W fleets | Rs 149/bike/mo | *pilot hypothesis, to be validated* |
| B2G Corridor Analytics | State Highway / Smart City SPVs | Annual zero-PII black-spot feed | *pilot hypothesis, to be validated* |

---

## Repo Structure & Ways to Run

```text
VexoraPulse/
├── frontend/     Vite + React 19 + TypeScript + Tailwind + Leaflet + Zustand + Playwright
├── backend/      FastAPI + Pydantic v2 + SQLAlchemy 2 + Redis + pytest
├── database/     schema.sql (PostGIS), seed.sql, supabase/profiles.sql (RLS)
├── shared/       test-vectors.json
└── docs/         architecture.md, TEST_REPORT.md, screenshots/, lighthouse-report.*
```

### Option A: Frontend-Only Simulation (Zero API Keys)

```bash
cd frontend
npm install
npm run dev
```

### Option B: Full Stack via Docker Compose

```bash
docker compose up --build
```

### Option C: Manual Backend + Database

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Apply [`database/schema.sql`](database/schema.sql) and [`database/seed.sql`](database/seed.sql) for PostgreSQL + PostGIS (see [`database/migrations/README.md`](database/migrations/README.md)).

<details>
<summary>Environment Variables, Supabase Auth Setup & API Reference</summary>

| File | Variable | Purpose |
|------|----------|---------|
| `frontend/.env.local` | `VITE_DATA_SOURCE` | `simulation` (default) or `api` |
| `frontend/.env.local` | `VITE_API_URL` | FastAPI base URL (`http://localhost:8000`) |
| `frontend/.env.local` | `VITE_SUPABASE_URL` | Supabase project URL (optional) |
| `frontend/.env.local` | `VITE_SUPABASE_ANON_KEY` | Supabase publishable anon key (never `service_role`) |
| `backend/.env` | `DATABASE_URL` | PostgreSQL + PostGIS DSN (optional; falls back to memory) |
| `backend/.env` | `REDIS_URL` | Redis DSN for heartbeat TTLs (optional) |
| `backend/.env` | `SUPABASE_JWT_SECRET` | Verifies write-endpoint JWTs when set |
| `backend/.env` | `FRONTEND_ORIGIN` | Allowed CORS origin (`http://localhost:5173`) |

**Supabase Auth Setup**: Run [`database/supabase/profiles.sql`](database/supabase/profiles.sql), configure Custom SMTP in Supabase Auth settings, and ensure the **Magic Link / Email OTP** email template includes `{{ .Token }}` so users receive the 6–8 digit code.

| Method & Path | Purpose |
|---------------|---------|
| `GET /api/v1/health` | Service & storage mode status |
| `POST /api/v1/classify` | Run Path A / Path B crash classifier |
| `POST /api/v1/ingest` | Ingest 4G JSON crash alert + WS broadcast |
| `POST /api/v1/ingest/sms` | Parse `VP1\|...` SMS webhook (rate-limited) |
| `GET /api/v1/triage` | Explainable hospital ranking (`lat`, `lng`, `severity`, `city`) |
| `POST /api/v1/hospitals/{id}/divert` | Toggle ER `Divert/Full` override |
| `POST /api/v1/hospitals/{id}/heartbeat` | Refresh 4h ER heartbeat TTL |
| `POST /api/v1/bystander/verify` | Verify 150 m bystander geofence (rate-limited) |
| `GET /api/v1/analytics/corridors` | Anonymized corridor black-spot list |
| `GET /api/v1/analytics/export.csv` | Download `vexorapulse_corridor_data.csv` |
| `WS /ws/incidents` | Live incident broadcast stream |

</details>

---

## Testing & Verification

| Suite | Command | Latest Result |
|-------|---------|---------------|
| Frontend Vitest (Unit, Parity, Auth, UI) | `cd frontend && npm test` | **44 / 44 passed** |
| Backend Pytest (Parity & API) | `cd backend && pytest -v` | **18 / 18 passed** |
| Playwright E2E (UI, Auth, 5 Roles, 90s Demo) | `cd frontend && npx playwright test` | **9 / 9 passed** |
| Lighthouse (`cd frontend && npm run preview`) | `npx lighthouse http://127.0.0.1:4173` | **Perf 79 · A11y 98 · BP 100 · SEO 91** |

- **Untested**: `docker compose up` and live PostgreSQL + PostGIS execution (`docker` is not installed on the verification host). See [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

---

## Limitations, Judge Q&A & Roadmap

<details>
<summary>Judge Q&A & Honest Assumptions</summary>

1. **Why only ~10s of supercapacitor runtime?** `2 × 2.7V 10F` in series = `5F` at `5.4V` (`~45J` usable to `3.3V` cutoff), enough for one alert transmission; bench validation required.
2. **How do you get hospital capacity without nationwide APIs?** Partner ERs use a 1-click heartbeat with a `4h` TTL; stale hospitals auto-expire rather than risking misrouting.
3. **Why a bike-mounted sensor instead of a phone?** Phones fly out of pockets or lose battery; chassis IMU measures true vehicle deceleration. Path B detects bike impact + immobility (`helmet BLE = future work`).

</details>

- **Roadmap**: TinyML acoustic crash verification, helmet BLE impact-pairing sensor, green-corridor traffic signal preemption, V2X hazard beacon.
- **Team**: <!-- TODO: TEAM_MEMBERS --> *Team member names & roles (TODO)*
- **License**: [MIT](LICENSE)
- **Acknowledgments**: Map tiles & geocoding data &copy; [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, rendered with [Leaflet](https://leafletjs.com/).
