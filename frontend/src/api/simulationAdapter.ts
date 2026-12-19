import {
  checkBystanderGeofence,
  classifyCrash,
  rankHospitalsForCrash,
} from '../engine';
import type {
  CityId,
  CorridorRecord,
  Hospital,
  LatLng,
  SeverityLevel,
  TelemetryInput,
} from '../engine';
import type { DataSourceAdapter } from './types';

export class SimulationAdapter implements DataSourceAdapter {
  readonly mode = 'simulation' as const;

  async classify(input: TelemetryInput) {
    return classifyCrash(input);
  }

  async triage(
    hospitals: Hospital[],
    crashCoords: LatLng,
    severity: SeverityLevel,
    _cityId: CityId,
  ) {
    return rankHospitalsForCrash(hospitals, crashCoords, severity);
  }

  async toggleDivert(_hospitalId: string, _diverted: boolean) {
    // Handled synchronously in Zustand store in simulation mode
  }

  async verifyBystander(bystanderCoords: LatLng, crashCoords: LatLng) {
    return checkBystanderGeofence(bystanderCoords, crashCoords);
  }

  async getCorridors(_cityId: CityId, fallbackCorridors: CorridorRecord[]) {
    return fallbackCorridors;
  }
}
