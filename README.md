# VexoraPulse

**No rider left waiting.**  
*(Formerly TRAUMA-LINK)*

VexoraPulse is an autonomous two-wheeler crash detection, 4G/SMS alert cascade, severity-matched trauma-hospital routing, and privacy-preserving black-box analytics platform for Tamil Nadu (Coimbatore, Chennai, Madurai, Trichy).

---

## Monorepo Structure

```text
VexoraPulse/
├── frontend/     Vite + React + TypeScript + Tailwind + Leaflet + Zustand + Supabase Auth
├── backend/      FastAPI (Python 3.11+) + Pydantic v2 + SQLAlchemy 2 + Redis + WebSocket
├── database/     PostgreSQL + PostGIS schema, illustrative seed, Supabase RLS profiles
├── shared/       test-vectors.json (language-neutral parity vectors for TS & Python)
└── docs/         Architecture, screenshots, TEST_REPORT.md, Lighthouse reports
```

---

## Quick Start

### 1. Frontend (Simulation Mode — Zero API Keys)

```bash
cd frontend
npm ci
npm run dev
```

Run tests and build:

```bash
cd frontend
npm test
npm run build
```

**Vercel Deployment**: Set **Root Directory = `frontend`** in Vercel Project Settings.

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: `http://localhost:8000/docs`.  
When `DATABASE_URL` or `REDIS_URL` are unset, the backend uses seeded in-memory repositories so it runs without Docker.

To connect the frontend to the backend, set in `frontend/.env.local`:

```env
VITE_DATA_SOURCE=api
VITE_API_URL=http://localhost:8000
```

If the backend is unreachable in `api` mode, the frontend falls back to `SimulationAdapter` and displays `"API offline - simulation"`.

### 3. Full Stack via Docker Compose

```bash
docker compose up --build
```

Applies `database/schema.sql` and `database/seed.sql` into PostgreSQL + PostGIS (`postgis/postgis:16-3.4-alpine`), starts Redis, and boots `backend` (add `--profile full` to also run `frontend`).

---

## Supabase Auth & Role Views (Optional)

1. Copy `frontend/.env.example` to `frontend/.env.local` and set your **publishable** Supabase values (never use a `service_role` key in the browser):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Run [`database/supabase/profiles.sql`](database/supabase/profiles.sql) in the Supabase SQL Editor to create `public.profiles` with Row-Level Security (`select`, `insert`, `update` restricted to `auth.uid() = id`).
3. **Without env vars**: VexoraPulse still runs cleanly; the login screen displays `"Auth not configured"` and **"Continue as Judge (no login)"** provides full demo access. Landing page (`/`), Demo Mode, and `/sos` never require login.
4. **Role-Scoped Tabs** (`1–8` shortcuts remain bound to canonical tab IDs):
   - `rider`: `1, 2, 6` | `ambulance`: `4, 5` | `hospital_er`: `4, 5` | `control_room`: `1–8` | `analyst`: `7, 8` | `judge`: `1–8`
   - **Limitation**: Roles are demo-selectable during onboarding for hackathon evaluation; production deployment requires verified agency/hospital invite tokens.

---

## Screenshots

| View | Preview |
|------|---------|
| Landing Page (`1440px`) | ![Landing Page](docs/screenshots/landing-1440.png) |
| Ops Console (`1440px`) | ![Ops Console 1440](docs/screenshots/console-1440.png) |
| Decision Lab Circuit (`1440px`) | ![Decision Lab](docs/screenshots/decision-lab-1440.png) |
| Explainable Triage (`1440px`) | ![Triage](docs/screenshots/triage-1440.png) |
| Login (`1440px`) | ![Login](docs/screenshots/auth-login-1440.png) |
| Role Onboarding (`1440px`) | ![Roles](docs/screenshots/auth-roles-1440.png) |
| Tablet Console (`1024px`) | ![Console 1024](docs/screenshots/console-1024.png) |
| Mobile Bottom Sheet (`390px`) | ![Console 390](docs/screenshots/console-390.png) |
| Public `/sos` Bystander Flow (`390px`) | ![Public SOS 390](docs/screenshots/public-sos-390.png) |

---

## Limitations & Honest Assumptions

- **Supercapacitor Hold-Up**: `2 × 2.7V 10F` in series yields `5F` at `5.4V` max (`~45J` usable down to `3.3V` cutoff). This supports **~10s of modem operation**—enough for one alert transmission; bench-validation required.
- **Hospital Capacity Data**: In pilot deployment, partner ERs use a lightweight 1-click heartbeat with a **4-hour TTL**. Stale hospitals auto-expire rather than risking misrouting.
- **Bike-Mounted Sensor vs Phone**: Path B detects abrupt high-G impact + immobility on the chassis-mounted unit; helmet BLE pairing is future work.
- **Illustrative & Modelled Data**: All hospital, ambulance, and corridor figures are seeded illustrative datasets. Revenue streams are marked *pilot hypothesis, to be validated*. Prototype BOM is **Rs 4,080** with a volume target of **Rs 2,000–2,500**.
