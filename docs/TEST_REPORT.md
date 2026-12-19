# VexoraPulse Test & Verification Report

## 1. Frontend Tests (`cd frontend && npm test`)

Test runner: **Vitest v3.2.7** (`jsdom` environment) — **44 / 44 PASS** (5 files)

- `src/engine/__tests__/engine.test.ts` (**18 tests**): Crash classifier presets & boundaries, `≤160`-char SMS payload, supercap math, `150 m` geofence, explainable triage (`Divert/Full`, `4h` TTL), Black-Box flash dump, BOM (`Rs 4,080`), CSV export.
- `src/engine/__tests__/parity.test.ts` (**14 tests**): Shared `shared/test-vectors.json` parity (all 4 presets, `4G`/`7G`/`60°`/`5°/s` boundaries, SMS round-trip, `149/150/151 m` geofence, `3h59m/4h01m` heartbeat expiry).
- `src/features/auth/__tests__/validators.test.ts` (**6 tests**): Email, 6–8 digit OTP, password strength/confirm, full name, error mapping, role tab permissions.
- `src/api/__tests__/adapter.test.ts` (**2 tests**): `SimulationAdapter` classification and `ApiAdapter` offline fallback callback.
- `src/App.test.tsx` (**4 tests**): Landing → Judge Demo → Console, Decision Lab presets & cancel, all 8 tabs & `[` toggle, City Switching, Demo Mode, Reset.

---

## 2. Backend Tests (`cd backend && .\.venv\Scripts\pytest.exe -v`)

Test runner: **pytest 9.2.0** (Python 3.14.2) — **18 / 18 PASS**

- `tests/test_parity.py` (**14 tests**): Loads `shared/test-vectors.json` and verifies 100% parity with the TypeScript engine.
- `tests/test_api.py` (**4 tests**): `/api/v1/health`, `/classify`, `/ingest`, `/ingest/sms`, `/triage` + `/divert` + `/heartbeat`, `/bystander/verify`, `/analytics/corridors`, `/analytics/export.csv`.

---

## 3. Live Headless Chromium E2E (`cd frontend && npx playwright test`)

Runner: **Playwright** (`@playwright/test`, Chromium `161.0.8219.4` against `npm run preview` at `http://127.0.0.1:4173`) — **9 / 9 PASS**

- `e2e/vexorapulse.spec.ts` (**2 tests**): Full UI, `Run Crash` hero, 7-stage `ChainStrip` (`SIM MM:SS · demo x20`), Decision Lab circuit, Triage, Dispatch, Bystander QR + `/sos` GPS, CSV export, `1440`/`1024`/`390` screenshots, and full 90s Demo Mode.
- `e2e/auth.spec.ts` (**7 tests**, Supabase mocked): `"Auth not configured"`, Judge Demo, `/console` redirect, Sign-Up OTP/password/profile/sign-out, and role-based tab visibility for all 5 roles.

---

## 4. Live Frontend `api` Mode + `uvicorn` Integration

- Started `uvicorn app.main:app --host 127.0.0.1 --port 8000` and `vite --host 127.0.0.1 --port 5173` with `VITE_DATA_SOURCE=api` and `VITE_API_URL=http://127.0.0.1:8000`.
- Verified in headless Chromium: toggling `Divert/Full` sent `POST http://127.0.0.1:8000/api/v1/hospitals/cbe-peelamedu-er/divert` -> **`200 OK`**, with `api-offline-chip` count = **`0`**.
- Verified live `uvicorn` JSON responses for `/api/v1/health`, `/classify`, `/triage`, `/bystander/verify`, and `/analytics/corridors`.

---

## 5. Lighthouse Audit (`cd frontend && npm run preview`)

- **Performance**: `79` (FCP `0.9 s`, LCP `0.9 s`, Speed Index `2.1 s`, TBT `780 ms`, CLS `0.096`)
- **Accessibility**: `98` | **Best Practices**: `100` | **SEO**: `91`
- Reports saved at `docs/lighthouse-report.report.html` and `docs/lighthouse-report.report.json`.

---

## 6. Explicitly UNTESTED

- **Docker Compose & Live PostgreSQL + PostGIS (`docker compose up`)**: **UNTESTED** because `docker` is not installed on this Windows host. `database/schema.sql`, `database/seed.sql`, and `docker-compose.yml` were authored and reviewed statically, and the backend ran against its in-memory repository fallback.
