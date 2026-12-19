import { create } from 'zustand';
import {
  buildBlackBoxSamples,
  buildSmsPayload,
  CITIES,
  classifyCrash,
  computeSupercapStatus,
  CRASH_PRESETS,
  createInitialBlackBoxState,
  DEFAULT_BASELINE_ASSUMPTIONS,
  DEFAULT_IMPACT_ASSUMPTIONS,
  freezeAndDumpBlackBox,
  HEARTBEAT_TTL_SEC,
  interpolateLatLng,
  parseSmsWebhook,
  rankHospitalsForCrash,
  selectNearestAmbulance,
  simulateAlertCascade,
} from '../engine';
import type {
  BlackBoxState,
  CascadeAttempt,
  CityId,
  CrashClassificationResult,
  CrashPresetId,
  DispatchStatus,
  GoldenHourBaselineAssumptions,
  Hospital,
  ImpactAssumptions,
  LatLng,
  NetworkQuality,
  ParsedSmsWebhook,
  RankedHospital,
  TelemetryInput,
} from '../engine';
import { isTabAllowedForRole, ROLE_META } from '../features/auth/roles';
import type { UserRole } from '../features/auth/roles';
import {
  createDataSourceAdapter,
  getConfiguredDataSourceMode,
  type DataSourceMode,
} from '../api';

const SIDEBAR_STORAGE_KEY = 'vexorapulse_sidebar_state';

function defaultSidebarWidth(): number {
  if (typeof window === 'undefined') return 432;
  return Math.max(340, Math.min(640, Math.round(window.innerWidth * 0.3)));
}

function loadSidebarPrefs(): { open: boolean; width: number } {
  const fallbackWidth = defaultSidebarWidth();
  try {
    const raw = localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (!raw) return { open: true, width: fallbackWidth };
    const parsed = JSON.parse(raw) as { open?: boolean; width?: number };
    return {
      open: typeof parsed.open === 'boolean' ? parsed.open : true,
      width:
        typeof parsed.width === 'number' && parsed.width >= 340 && parsed.width <= 680
          ? parsed.width
          : fallbackWidth,
    };
  } catch {
    return { open: true, width: fallbackWidth };
  }
}

function saveSidebarPrefs(open: boolean, width: number) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, JSON.stringify({ open, width }));
  } catch {
    // ignore storage errors
  }
}

export interface VexoraStore {
  view: 'landing' | 'console';
  cityId: CityId;
  sidebarOpen: boolean;
  sidebarWidth: number;
  activeTab: number; // 1..8
  userRole: UserRole;
  userDisplayName: string;
  dataSourceMode: DataSourceMode;
  apiOfflineFallback: boolean;

  // Telemetry & Decision Lab
  telemetry: TelemetryInput;
  activePreset: CrashPresetId | null;
  classification: CrashClassificationResult;
  buzzerActive: boolean;
  buzzerCountdownSec: number;
  buzzerCancelled: boolean;
  crashTriggered: boolean;
  crashCoords: LatLng;
  bikeId: string;

  // Golden Hour Clock (labelled simulated clock: 1 real sec = simSpeedFactor simulated sec)
  goldenHourRunning: boolean;
  goldenHourElapsedSec: number;
  goldenHourStopped: boolean;
  simSpeedFactor: number;
  baselineAssumptions: GoldenHourBaselineAssumptions;

  // Black-Box Replay
  blackBox: BlackBoxState;
  blackBoxTick: number;

  // Alert Cascade
  networkQuality: NetworkQuality;
  cascadeAttempts: CascadeAttempt[];
  cascadeDeliveredVia: '4G_HTTPS' | 'SMS_FALLBACK' | null;
  smsPayload: string;
  parsedWebhook: ParsedSmsWebhook | null;
  supercapDrainSec: number;

  // Triage & Hospital Match
  hospitals: Hospital[];
  rankedHospitals: RankedHospital[];
  selectedHospitalId: string | null;

  // Dispatch
  dispatchStatus: DispatchStatus;
  assignedAmbulanceId: string | null;
  ambulanceCoords: LatLng;
  dispatchProgress: number; // 0..1

  // Bystander QR SOS
  bystanderCoords: LatLng;

  // Map
  offlineMapMode: boolean;

  // Demo Mode
  demoModeActive: boolean;
  demoElapsedSec: number;
  demoCaption: string;

  // Impact
  impactAssumptions: ImpactAssumptions;

  // Actions
  enterConsole: (startDemo?: boolean) => void;
  exitToLanding: () => void;
  setCity: (cityId: CityId) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarWidth: (width: number) => void;
  setActiveTab: (tab: number) => void;
  setUserSession: (role: UserRole, displayName: string) => void;
  setApiOfflineFallback: (offline: boolean) => void;
  setOfflineMapMode: (offline: boolean) => void;

  updateTelemetry: (partial: Partial<TelemetryInput>) => void;
  applyPreset: (presetId: CrashPresetId) => void;
  cancelBuzzer: () => void;
  confirmCrashAlert: () => void;

  setNetworkQuality: (q: NetworkQuality) => void;
  triggerCascade: () => void;

  toggleHospitalDivert: (hospitalId: string) => void;
  fastForward4Hours: () => void;
  resetHeartbeats: () => void;
  selectHospital: (hospitalId: string) => void;

  startDispatch: () => void;
  advanceDispatchStep: () => void;

  setBystanderCoords: (coords: LatLng) => void;
  setBlackBoxScrubber: (index: number) => void;

  updateBaselineAssumptions: (partial: Partial<GoldenHourBaselineAssumptions>) => void;
  setSimSpeedFactor: (factor: number) => void;
  updateImpactAssumptions: (partial: Partial<ImpactAssumptions>) => void;

  startDemoMode: () => void;
  stopDemoMode: () => void;
  tickSecond: () => void;
  resetAll: () => void;
}

const initialPrefs = loadSidebarPrefs();
const initialCity = CITIES.coimbatore;
const initialTelemetry = CRASH_PRESETS.pothole.input;
const initialClassification = classifyCrash(initialTelemetry);
const initialHospitals = initialCity.hospitals.map((h) => ({ ...h }));
const initialRanked = rankHospitalsForCrash(
  initialHospitals,
  initialCity.defaultCrashCoords,
  initialClassification.severity,
);

export const useVexoraStore = create<VexoraStore>((set, get) => ({
  view: 'landing',
  cityId: 'coimbatore',
  sidebarOpen: initialPrefs.open,
  sidebarWidth: initialPrefs.width,
  activeTab: 1,
  userRole: 'judge',
  userDisplayName: 'Judge (Demo)',
  dataSourceMode: getConfiguredDataSourceMode(),
  apiOfflineFallback: false,

  telemetry: initialTelemetry,
  activePreset: 'pothole',
  classification: initialClassification,
  buzzerActive: false,
  buzzerCountdownSec: 15,
  buzzerCancelled: false,
  crashTriggered: false,
  crashCoords: initialCity.defaultCrashCoords,
  bikeId: initialCity.riders[0].id,

  goldenHourRunning: false,
  goldenHourElapsedSec: 0,
  goldenHourStopped: false,
  simSpeedFactor: 20,
  baselineAssumptions: { ...DEFAULT_BASELINE_ASSUMPTIONS },

  blackBox: createInitialBlackBoxState(initialTelemetry),
  blackBoxTick: 0,

  networkQuality: 'good',
  cascadeAttempts: [],
  cascadeDeliveredVia: null,
  smsPayload: buildSmsPayload({
    bikeId: initialCity.riders[0].id,
    city: 'coimbatore',
    coords: initialCity.defaultCrashCoords,
    impactG: initialTelemetry.impactG,
    severity: initialClassification.severity,
    path: initialClassification.path,
  }),
  parsedWebhook: null,
  supercapDrainSec: 0,

  hospitals: initialHospitals,
  rankedHospitals: initialRanked,
  selectedHospitalId: initialRanked.find((r) => r.eligible)?.hospital.id ?? null,

  dispatchStatus: 'idle',
  assignedAmbulanceId: initialCity.ambulances[0].id,
  ambulanceCoords: initialCity.ambulances[0].coords,
  dispatchProgress: 0,

  bystanderCoords: {
    lat: initialCity.defaultCrashCoords.lat + 0.0005,
    lng: initialCity.defaultCrashCoords.lng + 0.0004,
  },

  offlineMapMode: false,

  demoModeActive: false,
  demoElapsedSec: 0,
  demoCaption: '',

  impactAssumptions: { ...DEFAULT_IMPACT_ASSUMPTIONS },

  enterConsole: (startDemo = false) => {
    set({ view: 'console' });
    if (startDemo) {
      get().startDemoMode();
    }
  },

  exitToLanding: () => set({ view: 'landing', demoModeActive: false }),

  setCity: (cityId) => {
    const city = CITIES[cityId];
    const hospitals = city.hospitals.map((h) => ({ ...h }));
    const { telemetry } = get();
    const classification = classifyCrash(telemetry);
    const ranked = rankHospitalsForCrash(hospitals, city.defaultCrashCoords, classification.severity);
    const amb = selectNearestAmbulance(city.ambulances, city.defaultCrashCoords, classification.severity);

    set({
      cityId,
      crashCoords: city.defaultCrashCoords,
      bikeId: city.riders[0].id,
      hospitals,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
      assignedAmbulanceId: amb?.ambulance.id ?? city.ambulances[0].id,
      ambulanceCoords: amb?.ambulance.coords ?? city.ambulances[0].coords,
      bystanderCoords: {
        lat: city.defaultCrashCoords.lat + 0.0005,
        lng: city.defaultCrashCoords.lng + 0.0004,
      },
      dispatchStatus: 'idle',
      dispatchProgress: 0,
    });
  },

  toggleSidebar: () => {
    const next = !get().sidebarOpen;
    saveSidebarPrefs(next, get().sidebarWidth);
    set({ sidebarOpen: next });
  },

  setSidebarOpen: (open) => {
    saveSidebarPrefs(open, get().sidebarWidth);
    set({ sidebarOpen: open });
  },

  setSidebarWidth: (width) => {
    const clamped = Math.max(340, Math.min(680, width));
    saveSidebarPrefs(get().sidebarOpen, clamped);
    set({ sidebarWidth: clamped });
  },

  setActiveTab: (tab) => {
    const clamped = Math.max(1, Math.min(8, tab));
    if (!isTabAllowedForRole(get().userRole, clamped)) return;
    set({ activeTab: clamped, sidebarOpen: true });
  },

  setUserSession: (role, displayName) => {
    const allowed = ROLE_META[role].allowedTabs;
    const current = get().activeTab;
    const nextTab = allowed.includes(current) ? current : allowed[0];
    set({ userRole: role, userDisplayName: displayName, activeTab: nextTab });
  },

  setApiOfflineFallback: (offline) => set({ apiOfflineFallback: offline }),

  setOfflineMapMode: (offline) => set({ offlineMapMode: offline }),

  updateTelemetry: (partial) => {
    const nextTelemetry = { ...get().telemetry, ...partial };
    const classification = classifyCrash(nextTelemetry);
    const { crashCoords, hospitals } = get();
    const ranked = rankHospitalsForCrash(hospitals, crashCoords, classification.severity);

    set({
      telemetry: nextTelemetry,
      activePreset: null,
      classification,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
      buzzerCancelled: false,
    });

    if (classification.triggered) {
      if (classification.requiresBuzzerCountdown) {
        set({
          buzzerActive: true,
          buzzerCountdownSec: 15,
          crashTriggered: false,
        });
      } else {
        get().confirmCrashAlert();
      }
    } else {
      set({ buzzerActive: false, crashTriggered: false });
    }
  },

  applyPreset: (presetId) => {
    const preset = CRASH_PRESETS[presetId];
    const nextTelemetry = { ...preset.input };
    const classification = classifyCrash(nextTelemetry);
    const { crashCoords, hospitals } = get();
    const ranked = rankHospitalsForCrash(hospitals, crashCoords, classification.severity);

    set({
      telemetry: nextTelemetry,
      activePreset: presetId,
      classification,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
      buzzerCancelled: false,
    });

    if (classification.triggered) {
      if (classification.requiresBuzzerCountdown) {
        set({
          buzzerActive: true,
          buzzerCountdownSec: 15,
          crashTriggered: false,
        });
      } else {
        get().confirmCrashAlert();
      }
    } else {
      set({
        buzzerActive: false,
        crashTriggered: false,
        goldenHourRunning: false,
        goldenHourElapsedSec: 0,
        goldenHourStopped: false,
        blackBox: createInitialBlackBoxState(nextTelemetry),
        cascadeAttempts: [],
        cascadeDeliveredVia: null,
        dispatchStatus: 'idle',
        dispatchProgress: 0,
      });
    }
  },

  cancelBuzzer: () => {
    set({
      buzzerActive: false,
      buzzerCancelled: true,
      crashTriggered: false,
      goldenHourRunning: false,
      goldenHourElapsedSec: 0,
    });
  },

  confirmCrashAlert: () => {
    const { telemetry, cityId, crashCoords, bikeId, classification, hospitals } = get();
    const blackBox = freezeAndDumpBlackBox(telemetry);
    const smsPayload = buildSmsPayload({
      bikeId,
      city: cityId,
      coords: crashCoords,
      impactG: telemetry.impactG,
      severity: classification.severity,
      path: classification.path,
    });
    const ranked = rankHospitalsForCrash(hospitals, crashCoords, classification.severity);

    set({
      buzzerActive: false,
      crashTriggered: true,
      goldenHourRunning: true,
      goldenHourStopped: false,
      goldenHourElapsedSec: 0,
      blackBox,
      smsPayload,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
    });

    get().triggerCascade();
  },

  setNetworkQuality: (q) => {
    set({ networkQuality: q });
    if (get().crashTriggered) {
      get().triggerCascade();
    }
  },

  triggerCascade: () => {
    const { networkQuality, bikeId, cityId, crashCoords, telemetry, classification } = get();
    const smsPayload = buildSmsPayload({
      bikeId,
      city: cityId,
      coords: crashCoords,
      impactG: telemetry.impactG,
      severity: classification.severity,
      path: classification.path,
    });
    const result = simulateAlertCascade(networkQuality);
    const parsedWebhook =
      result.deliveredVia === 'SMS_FALLBACK' ? parseSmsWebhook(smsPayload) : null;

    set({
      cascadeAttempts: result.attempts,
      cascadeDeliveredVia: result.deliveredVia,
      smsPayload,
      parsedWebhook,
      supercapDrainSec: result.totalLatencyMs / 1000,
    });
  },

  toggleHospitalDivert: (hospitalId) => {
    const target = get().hospitals.find((h) => h.id === hospitalId);
    const nextDivert = target ? !target.divertOverride : true;
    const hospitals = get().hospitals.map((h) =>
      h.id === hospitalId ? { ...h, divertOverride: nextDivert } : h,
    );
    const ranked = rankHospitalsForCrash(
      hospitals,
      get().crashCoords,
      get().classification.severity,
    );
    set({
      hospitals,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
    });

    if (get().dataSourceMode === 'api' && !get().demoModeActive) {
      const adapter = createDataSourceAdapter(() => get().setApiOfflineFallback(true));
      void adapter.toggleDivert(hospitalId, nextDivert);
    }
  },

  fastForward4Hours: () => {
    const hospitals = get().hospitals.map((h) => ({
      ...h,
      heartbeatAgeSec: h.heartbeatAgeSec + HEARTBEAT_TTL_SEC,
    }));
    const ranked = rankHospitalsForCrash(
      hospitals,
      get().crashCoords,
      get().classification.severity,
    );
    set({
      hospitals,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
    });
  },

  resetHeartbeats: () => {
    const freshHospitals = CITIES[get().cityId].hospitals.map((h) => ({ ...h }));
    const ranked = rankHospitalsForCrash(
      freshHospitals,
      get().crashCoords,
      get().classification.severity,
    );
    set({
      hospitals: freshHospitals,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
    });
  },

  selectHospital: (hospitalId) => set({ selectedHospitalId: hospitalId }),

  startDispatch: () => {
    const city = CITIES[get().cityId];
    const nearest = selectNearestAmbulance(
      city.ambulances,
      get().crashCoords,
      get().classification.severity,
    );
    set({
      dispatchStatus: 'dispatched',
      assignedAmbulanceId: nearest?.ambulance.id ?? city.ambulances[0].id,
      ambulanceCoords: nearest?.ambulance.coords ?? city.ambulances[0].coords,
      dispatchProgress: 0.05,
    });
  },

  advanceDispatchStep: () => {
    const state = get();
    const city = CITIES[state.cityId];
    const amb =
      city.ambulances.find((a) => a.id === state.assignedAmbulanceId) ?? city.ambulances[0];
    const targetHospital =
      state.hospitals.find((h) => h.id === state.selectedHospitalId) ?? state.hospitals[0];

    const order: DispatchStatus[] = [
      'idle',
      'dispatched',
      'en_route',
      'on_scene',
      'to_hospital',
      'arrived',
    ];
    const idx = order.indexOf(state.dispatchStatus);
    const nextStatus = order[Math.min(order.length - 1, idx + 1)];

    let nextCoords = amb.baseCoords;
    let progress = 0;
    if (nextStatus === 'dispatched') {
      nextCoords = interpolateLatLng(amb.baseCoords, state.crashCoords, 0.15);
      progress = 0.15;
    } else if (nextStatus === 'en_route') {
      nextCoords = interpolateLatLng(amb.baseCoords, state.crashCoords, 0.65);
      progress = 0.45;
    } else if (nextStatus === 'on_scene') {
      nextCoords = state.crashCoords;
      progress = 0.6;
    } else if (nextStatus === 'to_hospital') {
      nextCoords = interpolateLatLng(state.crashCoords, targetHospital.coords, 0.55);
      progress = 0.85;
    } else if (nextStatus === 'arrived') {
      nextCoords = targetHospital.coords;
      progress = 1;
    }

    set({
      dispatchStatus: nextStatus,
      ambulanceCoords: nextCoords,
      dispatchProgress: progress,
      goldenHourRunning: nextStatus === 'arrived' ? false : state.goldenHourRunning,
      goldenHourStopped: nextStatus === 'arrived' ? true : state.goldenHourStopped,
    });
  },

  setBystanderCoords: (coords) => set({ bystanderCoords: coords }),

  setBlackBoxScrubber: (index) =>
    set((s) => ({
      blackBox: {
        ...s.blackBox,
        scrubberIndex: Math.max(0, Math.min(s.blackBox.samples.length - 1, index)),
      },
    })),

  updateBaselineAssumptions: (partial) =>
    set((s) => ({
      baselineAssumptions: { ...s.baselineAssumptions, ...partial },
    })),

  setSimSpeedFactor: (factor) =>
    set({ simSpeedFactor: Math.max(1, Math.min(60, Math.round(factor))) }),

  updateImpactAssumptions: (partial) =>
    set((s) => ({
      impactAssumptions: { ...s.impactAssumptions, ...partial },
    })),

  startDemoMode: () => {
    get().resetAll();
    set({
      view: 'console',
      sidebarOpen: true,
      demoModeActive: true,
      demoElapsedSec: 0,
      activeTab: 1,
      demoCaption: '00s: Normal highway riding — 15s RAM ring-buffer overwriting, 0 bytes to flash.',
    });
  },

  stopDemoMode: () => set({ demoModeActive: false, demoCaption: '' }),

  tickSecond: () => {
    const state = get();

    // 1. Golden hour simulated clock (1 real sec = simSpeedFactor simulated sec)
    if (state.goldenHourRunning && !state.goldenHourStopped) {
      set({ goldenHourElapsedSec: state.goldenHourElapsedSec + state.simSpeedFactor });
    }

    // 2. Buzzer 15s countdown for Path A
    if (state.buzzerActive) {
      if (state.buzzerCountdownSec <= 1) {
        get().confirmCrashAlert();
      } else {
        set({ buzzerCountdownSec: state.buzzerCountdownSec - 1 });
      }
    }

    // 3. Ring buffer live overwrite when not frozen
    if (!state.blackBox.frozen) {
      const nextTick = state.blackBoxTick + 1;
      set({
        blackBoxTick: nextTick,
        blackBox: {
          ...state.blackBox,
          samples: buildBlackBoxSamples(state.telemetry, nextTick),
        },
      });
    }

    // 4. Scripted 90-second Demo Mode choreography
    if (state.demoModeActive) {
      const t = state.demoElapsedSec + 1;
      set({ demoElapsedSec: t });

      if (t === 3) {
        get().applyPreset('pothole');
        set({
          activeTab: 1,
          demoCaption: '03s: Pothole (3.2G) rejected by IMU gate — no false alarm.',
        });
      } else if (t === 9) {
        get().applyPreset('flyover_drift');
        set({
          activeTab: 1,
          demoCaption: '09s: Flyover GPS drift (42 km/h jump, 0.8G) rejected.',
        });
      } else if (t === 16) {
        get().applyPreset('high_speed_ejection');
        set({
          activeTab: 1,
          demoCaption: '16s: 11.4G high-speed impact + immobility -> Path B immediate alert!',
        });
      } else if (t === 26) {
        set({
          activeTab: 2,
          demoCaption: '26s: 15s RAM ring-buffer frozen & dumped to flash (0 routine trips logged).',
        });
      } else if (t === 36) {
        get().setNetworkQuality('dead');
        set({
          activeTab: 3,
          demoCaption: '36s: Dead zone! 4G HTTPS fails 3 retries -> auto-fallback to ≤160-char SMS.',
        });
      } else if (t === 48) {
        set({
          activeTab: 4,
          demoCaption: '48s: Explainable hospital triage — Level-1 trauma with CT + Blood Bank.',
        });
      } else if (t === 58) {
        get().startDispatch();
        set({
          activeTab: 5,
          demoCaption: '58s: Nearest ALS 108 ambulance dispatched to crash coordinates.',
        });
      } else if (t === 66) {
        get().advanceDispatchStep(); // en_route
        set({ demoCaption: '66s: Ambulance en route on highway corridor.' });
      } else if (t === 74) {
        get().advanceDispatchStep(); // on_scene
        set({ demoCaption: '74s: Ambulance on scene — trauma stabilization.' });
      } else if (t === 82) {
        get().advanceDispatchStep(); // to_hospital
        set({ demoCaption: '82s: Transporting rider to matched Level-1 Trauma ER.' });
      } else if (t >= 89) {
        get().advanceDispatchStep(); // arrived -> stops Golden Hour Clock
        set({
          demoModeActive: false,
          demoCaption: '90s: Rider arrived at ER! Golden Hour Clock stopped.',
        });
      }
    }
  },

  resetAll: () => {
    const city = CITIES[get().cityId];
    const telemetry = { ...CRASH_PRESETS.pothole.input };
    const classification = classifyCrash(telemetry);
    const hospitals = city.hospitals.map((h) => ({ ...h }));
    const ranked = rankHospitalsForCrash(hospitals, city.defaultCrashCoords, classification.severity);
    const amb = city.ambulances[0];

    set({
      telemetry,
      activePreset: 'pothole',
      classification,
      buzzerActive: false,
      buzzerCountdownSec: 15,
      buzzerCancelled: false,
      crashTriggered: false,
      crashCoords: city.defaultCrashCoords,
      goldenHourRunning: false,
      goldenHourElapsedSec: 0,
      goldenHourStopped: false,
      blackBox: createInitialBlackBoxState(telemetry),
      networkQuality: 'good',
      cascadeAttempts: [],
      cascadeDeliveredVia: null,
      parsedWebhook: null,
      supercapDrainSec: 0,
      hospitals,
      rankedHospitals: ranked,
      selectedHospitalId: ranked.find((r) => r.eligible)?.hospital.id ?? null,
      dispatchStatus: 'idle',
      assignedAmbulanceId: amb.id,
      ambulanceCoords: amb.coords,
      dispatchProgress: 0,
      demoModeActive: false,
      demoElapsedSec: 0,
      demoCaption: '',
      activeTab: 1,
    });
  },
}));

export function getSupercapSnapshot(drainSec: number) {
  return computeSupercapStatus(drainSec);
}
