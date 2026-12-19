import { ApiAdapter } from './apiAdapter';
import { SimulationAdapter } from './simulationAdapter';
import type { DataSourceAdapter, DataSourceMode } from './types';

export type { DataSourceAdapter, DataSourceMode } from './types';
export { SimulationAdapter } from './simulationAdapter';
export { ApiAdapter } from './apiAdapter';

export function getConfiguredDataSourceMode(): DataSourceMode {
  const raw = (import.meta.env.VITE_DATA_SOURCE as string | undefined)?.trim().toLowerCase();
  return raw === 'api' ? 'api' : 'simulation';
}

export function getConfiguredApiUrl(): string {
  return (
    (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:8000'
  );
}

export function createDataSourceAdapter(onOfflineFallback?: () => void): DataSourceAdapter {
  if (getConfiguredDataSourceMode() === 'api') {
    return new ApiAdapter(getConfiguredApiUrl(), onOfflineFallback);
  }
  return new SimulationAdapter();
}
