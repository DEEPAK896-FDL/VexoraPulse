# VexoraPulse Monorepo Architecture

```
VexoraPulse/
├── frontend/     Vite + React + TypeScript + Tailwind + Leaflet + Zustand + Supabase Auth
├── backend/      FastAPI + Pydantic v2 + SQLAlchemy 2 + Redis + WebSocket (/ws/incidents)
├── database/     PostgreSQL + PostGIS schema, illustrative seed, Supabase RLS profiles
├── shared/       test-vectors.json (cross-language parity between TS Vitest & Python pytest)
└── docs/         Architecture notes, screenshots, TEST_REPORT.md, Lighthouse reports
```

## Data-Source Adapter Pattern
- `VITE_DATA_SOURCE=simulation` (default): uses `SimulationAdapter` (`frontend/src/engine/`), requiring zero backend or API keys.
- `VITE_DATA_SOURCE=api`: uses `ApiAdapter` targeting `VITE_API_URL/api/v1/*`. If the backend is unreachable, it automatically falls back to `SimulationAdapter` and displays the `"API offline - simulation"` indicator in the TopBar.
- Landing hero, Demo Mode, and public `/sos` always operate in simulation mode.
