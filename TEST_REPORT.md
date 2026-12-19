# VexoraPulse Test & Verification Report

## 1. Automated Unit & UI Integration Tests (`npm test`)

Test runner: **Vitest v3.2.7** (`jsdom` environment) — **28 / 28 PASS**

- **Engine Unit Tests** (`src/engine/__tests__/engine.test.ts` — 18 tests): Crash classifier presets & boundaries (`4G`, `7G`, `60°`, `5°/s`, `10s` sustain), `≤160`-char SMS payload & webhook round-trip, `5F / 5.4V / ~45J` supercap drain, `150 m` bystander geofence, explainable hospital triage with fictionalized illustrative names (`Divert/Full`, `4h` TTL expiry), Black-Box flash dump (`0` trips logged), BOM (`Rs 4,080`), CSV (`vexorapulse_corridor_data.csv`).
- **Auth & Role Validators** (`src/features/auth/__tests__/validators.test.ts` — 6 tests): Email, 6–8 digit OTP, password length/confirm/strength, full name, generic/429/expired error mapping, and exact allowed tab IDs for `rider`, `ambulance`, `hospital_er`, `control_room`, `analyst`, `judge`.
- **UI Integration Tests** (`src/App.test.tsx` — 4 tests): Landing Page (`Run Crash` hero, `READY` idle Golden Hour Clock) → Judge Demo → Console transition, Decision Lab presets & Path A cancel, all 8 sidebar tabs & `[` toggle, City Switching, Demo Mode, and Reset.

---

## 2. Live Headless Chromium E2E Tests (`npx playwright test`)

Runner: **Playwright** (`@playwright/test`, Chromium `161.0.8219.4` against `npm run preview` at `http://127.0.0.1:4173`) — **9 / 9 PASS**

### Core App & Responsive (`e2e/vexorapulse.spec.ts` — 2 tests)
- Full UI, `Run Crash` 15s hero, 7-stage `ChainStrip` with `SIM MM:SS · demo x20` simulated clock, Decision Lab circuit + WebAudio toggle, Triage cards & `Divert/Full` + `4h` fast-forward, Dispatch to ER arrival, Bystander QR `window.location.origin + /sos`, public `/sos` route with `"Use my real GPS"` + collapsible `"Demo controls"`, CSV export, `1440`/`1024`/`390` screenshots, zero app console errors.
- Full 90-second scripted Demo Mode start-to-finish stopping Golden Hour Clock.

### Auth & Role Views (`e2e/auth.spec.ts` — 7 tests, Supabase network mocked)
1. `"Auth not configured"` banner when env vars are missing, Judge Demo full access, protected `/console` redirect, and public `/sos` access without login.
2. Full Sign-Up flow: Email → 6–8 digit OTP entry + 60s resend countdown + wrong/expired code error → Set Password + strength meter → Profile + Role selection (`rider` → tabs `1, 2, 6`) → Sign Out.
3–7. Role-based sidebar tab visibility verified for all 5 selectable roles: `rider` (`1,2,6`), `ambulance` (`4,5`), `hospital_er` (`4,5`), `control_room` (`1–8`), `analyst` (`7,8`).

### Screenshots (`docs/screenshots/` — 15 files)
- `landing-1440.png`, `console-1440.png`, `decision-lab-1440.png`, `triage-1440.png`
- `auth-login-1440.png`, `auth-roles-1440.png`
- `role-rider-1440.png`, `role-ambulance-1440.png`, `role-hospital-er-1440.png`, `role-control-room-1440.png`, `role-analyst-1440.png`
- `console-1024.png`
- `console-390.png`, `bystander-qr-390.png`, `public-sos-390.png`

---

## 3. Lighthouse Audit (`npm run preview`)

- **Performance**: `81` (FCP `0.9 s`, LCP `0.9 s`, Speed Index `1.9 s`, TBT `690 ms`, CLS `0.094`)
- **Accessibility**: `98`
- **Best Practices**: `100`
- **SEO**: `91`
- Reports saved at `docs/lighthouse-report.report.html` and `docs/lighthouse-report.report.json`.

---

## 4. TypeScript Strictness & Production Build (`npm run build`)

- `tsconfig.json` confirmed with `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`.
- `tsc -b && vite build` succeeded with **0 errors**.
