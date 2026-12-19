import { describe, expect, it, vi } from 'vitest';
import { ApiAdapter, SimulationAdapter } from '../index';
import { CRASH_PRESETS } from '../../engine';

describe('DataSourceAdapter', () => {
  it('SimulationAdapter classifies crashes locally', async () => {
    const adapter = new SimulationAdapter();
    expect(adapter.mode).toBe('simulation');
    const res = await adapter.classify(CRASH_PRESETS.high_speed_ejection.input);
    expect(res.path).toBe('PATH_B');
    expect(res.triggered).toBe(true);
  });

  it('ApiAdapter falls back to SimulationAdapter and triggers offline callback when backend is unreachable', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    vi.stubGlobal('fetch', fetchMock);
    const onOffline = vi.fn();

    const adapter = new ApiAdapter('http://127.0.0.1:9999', onOffline);
    const res = await adapter.classify(CRASH_PRESETS.pothole.input);

    expect(res.path).toBe('IGNORED');
    expect(onOffline).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
