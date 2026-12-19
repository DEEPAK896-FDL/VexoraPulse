# VexoraPulse

**No rider left waiting.**  
*(Formerly TRAUMA-LINK)*

VexoraPulse is an autonomous two-wheeler crash detection, 4G/SMS alert cascade, severity-matched trauma-hospital routing, and privacy-preserving black-box analytics platform designed for Tamil Nadu highway corridors (Chennai, Coimbatore, Madurai, Trichy).

---

## Quick Start (Zero API Keys)

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```

Build for production (deployable directly to Vercel):

```bash
npm run build
```

---

## Supabase Auth & Role Views (Optional)

1. Copy `.env.example` to `.env.local` and set your **publishable** Supabase values (never use a `service_role` key in the browser):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create `public.profiles` with Row-Level Security (`select`, `insert`, `update` restricted to `auth.uid() = id`).
3. **Without env vars**: VexoraPulse still runs cleanly; the login screen displays `"Auth not configured"` and **"Continue as Judge (no login)"** provides full demo access. Landing page (`/`), Demo Mode, and the public `/sos` bystander flow never require login.
4. **Role-Scoped Tabs** (`1–8` shortcuts remain bound to canonical tab IDs):
   - `rider`: `1, 2, 6` | `ambulance`: `4, 5` | `hospital_er`: `4, 5` | `control_room`: `1–8` | `analyst`: `7, 8` | `judge`: `1–8`
   - **Limitation**: Roles are demo-selectable during onboarding for hackathon evaluation; production deployment requires verified agency/hospital invite tokens.

---

## Architecture

- `src/engine/` — Pure, typed simulation engine with zero React dependencies so a FastAPI backend can replace it cleanly:
  - `crashClassifier.ts` — Dual-path IMU crash classifier (Path A / Path B / Ignored) + 200Hz waveform generator.
  - `blackBox.ts` — 15-second volatile RAM ring-buffer; freezes & dumps to flash only on crash trigger.
  - `alertCascade.ts` — 4G HTTPS (3 retries in 5s) → ≤160-char GSM SMS fallback + webhook parser + supercapacitor energy model.
  - `triage.ts` — Severity-matched hospital ranking with explainable exclusions and 4-hour heartbeat TTL auto-expiry.
  - `dispatch.ts` — Nearest suitable 108 ambulance selection and lifecycle progression.
  - `geofence.ts` — Haversine 150 m anti-spam geofence for Bystander QR SOS.
  - `analytics.ts` — Anonymized Vehicle Protection Score and corridor CSV export (`vexorapulse_corridor_data.csv`).
  - `impact.ts` — Golden Hour savings model, prototype BOM (`Rs 4,080`), and revenue hypotheses.
- `src/store/useVexoraStore.ts` — Zustand state store with persisted sidebar preferences and 90-second Demo Mode choreography.
- `src/components/` — `LandingPage`, `TopBar`, `MapView` (Leaflet + stylized grid fallback), `RightSidebar`, and `BrandLogo`.
- `src/features/` — All 8 interactive operations tabs.

---

## How `/src/engine` Maps to Real Firmware Logic

1. **200Hz IMU Interrupt Loop (`crashClassifier.ts`)**:
   - **Path A**: `4G ≤ impact ≤ 7G` AND `tilt > 60°` AND `gyro < 5°/s` sustained for `10s` → triggers a `15s` 85dB handlebar buzzer countdown with an `"I'm OK"` cancel button before dispatching.
   - **Path B**: `impact > 7G` AND `gyro < 5°/s` → immediate alert even if `tilt ≤ 60°` (`abrupt high-G impact signature + immobility; bike-mounted sensor; helmet BLE sensor = future work`).
   - **Otherwise**: ignored with explicit rejection reason (e.g., pothole or flyover GPS drift).
2. **Volatile RAM Ring-Buffer (`blackBox.ts`)**:
   - Overwrites a 15-second circular buffer in RAM (`0` bytes written to flash during normal riding). On crash trigger, dumps the 15s pre-crash braking curve and impact vector to flash and queues for transmission.
3. **4G → ≤160-char SMS Cascade (`alertCascade.ts`)**:
   - Attempts 3 HTTPS POST retries within 5 seconds; on failure, falls back to a compressed `≤160`-character `VP1|...` SMS payload powered by the supercapacitor bank.

---

## Screenshots

| View | Preview |
|------|---------|
| Landing Page (`1440px`) | ![Landing Page](docs/screenshots/landing-1440.png) |
| Ops Console (`1440px`) | ![Ops Console 1440](docs/screenshots/console-1440.png) |
| Decision Lab Circuit (`1440px`) | ![Decision Lab](docs/screenshots/decision-lab-1440.png) |
| Explainable Triage (`1440px`) | ![Triage](docs/screenshots/triage-1440.png) |
| Tablet Console (`1024px`) | ![Console 1024](docs/screenshots/console-1024.png) |
| Mobile Bottom Sheet (`390px`) | ![Console 390](docs/screenshots/console-390.png) |
| Public `/sos` Bystander Flow (`390px`) | ![Public SOS 390](docs/screenshots/public-sos-390.png) |

---

## Limitations & Honest Assumptions

- **Supercapacitor Hold-Up**: `2 × 2.7V 10F` in series yields `5F` at `5.4V` max (`~45J` usable down to `3.3V` cutoff). This supports **~10s of modem operation**—enough for one alert transmission; bench-validation required.
- **Hospital Capacity Data**: In pilot deployment, partner ERs use a lightweight 1-click heartbeat with a **4-hour TTL**. Stale hospitals auto-expire rather than risking misrouting.
- **Bike-Mounted Sensor vs Phone**: Path B detects abrupt high-G impact + immobility on the chassis-mounted unit; helmet BLE pairing is future work.
- **Illustrative & Modelled Data**: All hospital, ambulance, and corridor figures are seeded illustrative datasets. Revenue streams are marked *pilot hypothesis, to be validated*. Prototype BOM is **Rs 4,080** with a volume target of **Rs 2,000–2,500**.
