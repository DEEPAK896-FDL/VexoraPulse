import type {
  CityId,
  CorridorRecord,
  Hospital,
  LatLng,
  SeverityLevel,
  TelemetryInput,
} from '../engine';
import { SimulationAdapter } from './simulationAdapter';
import type { DataSourceAdapter } from './types';

export class ApiAdapter implements DataSourceAdapter {
  readonly mode = 'api' as const;
  private readonly baseUrl: string;
  private readonly fallback = new SimulationAdapter();
  private readonly onOfflineFallback?: () => void;

  constructor(baseUrl: string, onOfflineFallback?: () => void) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.onOfflineFallback = onOfflineFallback;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(init?.headers ?? {}),
        },
      });
      if (!res.ok) {
        throw new Error(`API ${res.status}`);
      }
      return (await res.json()) as T;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async classify(input: TelemetryInput) {
    try {
      return await this.request<ReturnType<SimulationAdapter['classify']> extends Promise<infer R> ? R : never>(
        '/api/v1/classify',
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      );
    } catch {
      this.onOfflineFallback?.();
      return this.fallback.classify(input);
    }
  }

  async triage(
    hospitals: Hospital[],
    crashCoords: LatLng,
    severity: SeverityLevel,
    cityId: CityId,
  ) {
    try {
      const qs = new URLSearchParams({
        lat: String(crashCoords.lat),
        lng: String(crashCoords.lng),
        severity,
        city: cityId,
      });
      return await this.request<ReturnType<SimulationAdapter['triage']> extends Promise<infer R> ? R : never>(
        `/api/v1/triage?${qs.toString()}`,
      );
    } catch {
      this.onOfflineFallback?.();
      return this.fallback.triage(hospitals, crashCoords, severity, cityId);
    }
  }

  async toggleDivert(hospitalId: string, diverted: boolean) {
    try {
      await this.request(`/api/v1/hospitals/${encodeURIComponent(hospitalId)}/divert`, {
        method: 'POST',
        body: JSON.stringify({ diverted }),
      });
    } catch {
      this.onOfflineFallback?.();
    }
  }

  async verifyBystander(bystanderCoords: LatLng, crashCoords: LatLng) {
    try {
      return await this.request<
        ReturnType<SimulationAdapter['verifyBystander']> extends Promise<infer R> ? R : never
      >('/api/v1/bystander/verify', {
        method: 'POST',
        body: JSON.stringify({
          bystander_lat: bystanderCoords.lat,
          bystander_lng: bystanderCoords.lng,
          crash_lat: crashCoords.lat,
          crash_lng: crashCoords.lng,
        }),
      });
    } catch {
      this.onOfflineFallback?.();
      return this.fallback.verifyBystander(bystanderCoords, crashCoords);
    }
  }

  async getCorridors(cityId: CityId, fallbackCorridors: CorridorRecord[]) {
    try {
      return await this.request<CorridorRecord[]>(
        `/api/v1/analytics/corridors?city=${encodeURIComponent(cityId)}`,
      );
    } catch {
      this.onOfflineFallback?.();
      return this.fallback.getCorridors(cityId, fallbackCorridors);
    }
  }
}
