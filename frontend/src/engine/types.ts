export type CityId = 'chennai' | 'coimbatore' | 'madurai' | 'trichy';

export interface LatLng {
  lat: number;
  lng: number;
}

export type NetworkQuality = 'good' | 'weak' | 'dead';

export type CrashPresetId = 'pothole' | 'flyover_drift' | 'slide_fall' | 'high_speed_ejection';

export type CrashPath = 'PATH_A' | 'PATH_B' | 'IGNORED';

export type SeverityLevel = 'Low' | 'Moderate' | 'Critical';

export interface TelemetryInput {
  speedKmh: number;
  impactG: number;
  tiltDeg: number;
  gyroDegPerSec: number;
  gpsDriftKmh: number;
  sustainSeconds: number;
}

export interface VerdictTraceStep {
  step: number;
  label: string;
  condition: string;
  passed: boolean;
  detail: string;
}

export interface CrashClassificationResult {
  path: CrashPath;
  triggered: boolean;
  requiresBuzzerCountdown: boolean;
  severity: SeverityLevel;
  headline: string;
  reason: string;
  sensorNote: string;
  trace: VerdictTraceStep[];
}

export interface ImuSample {
  tMs: number;
  accelG: number;
  gyroDegPerSec: number;
  tiltDeg: number;
  speedKmh: number;
}

export interface BlackBoxSample {
  offsetSec: number; // -15 to 0
  speedKmh: number;
  brakingG: number;
  impactG: number;
  tiltDeg: number;
  vectorAngleDeg: number;
}

export interface BlackBoxState {
  bufferWindowSec: 15;
  tripsLogged: 0;
  flashBytesWrittenNormal: 0;
  frozen: boolean;
  dumpedToFlash: boolean;
  flashDumpBytes: number;
  queuedForTransmission: boolean;
  samples: BlackBoxSample[];
  scrubberIndex: number;
}

export type CascadeChannel = '4G_HTTPS' | 'SMS_FALLBACK';

export interface CascadeAttempt {
  attempt: number;
  channel: CascadeChannel;
  elapsedMs: number;
  status: 'pending' | 'retrying' | 'failed' | 'delivered';
  detail: string;
}

export interface SupercapStatus {
  topology: string;
  capacitanceF: number;
  maxVoltageV: number;
  cutoffVoltageV: number;
  usableJoules: number;
  chargePercent: number;
  remainingSeconds: number;
  claimNote: string;
}

export interface ParsedSmsWebhook {
  protocol: string;
  bikeId: string;
  city: CityId;
  lat: number;
  lng: number;
  impactG: number;
  severity: SeverityLevel;
  path: CrashPath;
  timestampUtc: string;
}

export interface Hospital {
  id: string;
  city: CityId;
  name: string;
  tier: 'Level-1 Trauma' | 'Level-2 Trauma' | 'General ER';
  coords: LatLng;
  icuBedsAvailable: number;
  hasCT: boolean;
  hasBloodBank: boolean;
  heartbeatAgeSec: number; // 0 = fresh, >= 14400 = stale (>4h TTL)
  divertOverride: boolean;
  isIllustrative: true;
}

export interface RankedHospital {
  hospital: Hospital;
  distanceKm: number;
  etaMin: number;
  score: number;
  eligible: boolean;
  exclusionReasons: string[];
  selectionReasons: string[];
}

export type DispatchStatus =
  | 'idle'
  | 'dispatched'
  | 'en_route'
  | 'on_scene'
  | 'to_hospital'
  | 'arrived';

export interface Ambulance {
  id: string;
  callsign: string;
  city: CityId;
  type: 'ALS' | 'BLS';
  coords: LatLng;
  baseCoords: LatLng;
  isIllustrative: true;
}

export interface RiderMarker {
  id: string;
  label: string;
  coords: LatLng;
  speedKmh: number;
}

export interface CorridorRecord {
  id: string;
  city: CityId;
  corridorName: string;
  coords: LatLng;
  incidentsLast90d: number;
  avgImpactG: number;
  medianResponseMin: number;
  riskScore: number; // 0-100
  primaryHazard: string;
}

export interface CityConfig {
  id: CityId;
  name: string;
  code: string;
  center: LatLng;
  defaultCrashCoords: LatLng;
  riders: RiderMarker[];
  hospitals: Hospital[];
  ambulances: Ambulance[];
  corridors: CorridorRecord[];
}

export interface GoldenHourBaselineAssumptions {
  manualDiscoveryMin: number; // e.g., 14 min unconscious rider wait
  manual108CallQueueMin: number; // e.g., 4 min
  manualAmbulanceDispatchMin: number; // e.g., 18 min
  wrongHospitalTransferPenaltyMin: number; // e.g., 16 min
}

export interface ImpactAssumptions {
  annualTwoWheelerCrashesCity: number;
  baselineGoldenHourMin: number;
  vexoraResponseMin: number;
  fleetAdoptionPercent: number;
}

export interface BomLineItem {
  component: string;
  spec: string;
  prototypeCostInr: number;
  volumeTargetInr: string;
}

export interface RevenueHypothesis {
  stream: string;
  payer: string;
  unitModel: string;
  pilotStatus: 'pilot hypothesis, to be validated';
  rationale: string;
}
