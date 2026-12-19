import type {
  CityId,
  CorridorRecord,
  CrashClassificationResult,
  Hospital,
  LatLng,
  RankedHospital,
  SeverityLevel,
  TelemetryInput,
} from '../engine';
import type { GeofenceCheckResult } from '../engine';

export type DataSourceMode = 'simulation' | 'api';

export interface DataSourceAdapter {
  readonly mode: DataSourceMode;
  classify(input: TelemetryInput): Promise<CrashClassificationResult>;
  triage(
    hospitals: Hospital[],
    crashCoords: LatLng,
    severity: SeverityLevel,
    cityId: CityId,
  ): Promise<RankedHospital[]>;
  toggleDivert(hospitalId: string, diverted: boolean): Promise<void>;
  verifyBystander(
    bystanderCoords: LatLng,
    crashCoords: LatLng,
  ): Promise<GeofenceCheckResult>;
  getCorridors(cityId: CityId, fallbackCorridors: CorridorRecord[]): Promise<CorridorRecord[]>;
}
