import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useVexoraStore } from './store/useVexoraStore';

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

// Mock Recharts ResponsiveContainer so charts render cleanly in jsdom
vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 400, height: 200 }}>{children}</div>
    ),
  };
});

// Mock Leaflet to avoid canvas/DOM layout issues in jsdom while keeping MapView mountable
vi.mock('leaflet', () => {
  const chainable = {
    addTo: () => chainable,
    on: () => chainable,
    bindTooltip: () => chainable,
    clearLayers: () => chainable,
    setView: () => chainable,
    hasLayer: () => false,
    removeLayer: () => chainable,
    invalidateSize: () => chainable,
    remove: () => undefined,
  };
  return {
    default: {
      map: () => chainable,
      tileLayer: () => chainable,
      layerGroup: () => chainable,
      divIcon: () => ({}),
      marker: () => chainable,
      polyline: () => chainable,
      circle: () => chainable,
    },
  };
});

async function enterConsoleAsJudge() {
  const enterButtons = screen.getAllByRole('button', { name: /Enter Live Console/i });
  fireEvent.click(enterButtons[0]);
  const judgeBtn = await screen.findByRole(
    'button',
    { name: /Continue as Judge/i },
    { timeout: 10000 },
  );
  fireEvent.click(judgeBtn);
}

describe('VexoraPulse Full UI Integration', () => {
  beforeEach(() => {
    useVexoraStore.getState().exitToLanding();
    useVexoraStore.getState().resetAll();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Landing Page and transitions to Live Console via Judge Demo', { timeout: 15000 }, async () => {
    render(<App />);
    expect(screen.getAllByText(/The 60-Minute Chain\./i).length).toBeGreaterThan(0);
    expect(screen.getByText(/No rider left waiting\./i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Run Crash/i })).toBeTruthy();

    await enterConsoleAsJudge();

    const clock = await screen.findByTestId('golden-hour-clock', {}, { timeout: 10000 });
    expect(clock.textContent).toBe('READY');
    expect((await screen.findAllByText(/Decision Lab/i, {}, { timeout: 10000 })).length).toBeGreaterThan(0);
  });

  it('tests Decision Lab presets, Path A buzzer cancel, and Path B trigger', { timeout: 15000 }, async () => {
    render(<App />);
    await enterConsoleAsJudge();

    // Slide/Fall -> Path A 15s buzzer countdown + Handlebar "I'm OK" cancel
    fireEvent.click(await screen.findByRole('button', { name: /Slide\/Fall/i }, { timeout: 10000 }));
    expect(screen.getByText(/85dB Handlebar Buzzer Active/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /I'm OK/i }));
    expect(screen.getByText(/alert cancelled, zero emergency dispatch/i)).toBeTruthy();

    // High-speed ejection -> Path B immediate alert
    fireEvent.click(screen.getByRole('button', { name: /High-speed ejection/i }));
    expect(screen.getByText(/PATH B: IMMEDIATE CRASH ALERT/i)).toBeTruthy();
  });

  it('switches all 8 sidebar tabs via keyboard shortcuts and tests core actions', { timeout: 15000 }, async () => {
    render(<App />);
    await enterConsoleAsJudge();
    fireEvent.click(await screen.findByRole('button', { name: /High-speed ejection/i }));

    // Tab 2: Black-Box Replay
    fireEvent.keyDown(window, { key: '2' });
    expect(
      await screen.findByText(/15s RAM Buffer Frozen & Dumped to Flash/i, {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByText(/Zero bytes written to flash during normal riding/i)).toBeTruthy();

    // Tab 3: Alert Cascade
    fireEvent.keyDown(window, { key: '3' });
    fireEvent.click(await screen.findByRole('button', { name: /Dead Zone/i }, { timeout: 5000 }));
    expect(screen.getAllByText(/SMS_FALLBACK/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/~45J/i)).toBeTruthy();

    // Tab 4: Triage & ER Match
    fireEvent.keyDown(window, { key: '4' });
    const divertButtons = await screen.findAllByRole(
      'button',
      { name: /Divert\/Full/i },
      { timeout: 5000 },
    );
    fireEvent.click(divertButtons[0]);
    expect(screen.getByText(/Excluded: ER Divert\/Full override active/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Fast-forward 4h/i }));
    expect(screen.getByText(/All hospitals excluded or expired/i)).toBeTruthy();

    // Tab 5: Ambulance Dispatch
    fireEvent.keyDown(window, { key: '5' });
    fireEvent.click(
      await screen.findByRole('button', { name: /Dispatch Nearest Ambulance/i }, { timeout: 5000 }),
    );
    for (let i = 0; i < 4; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Advance Dispatch Stage/i }));
    }
    expect(screen.getByText(/Golden Hour Clock stopped/i)).toBeTruthy();

    // Tab 6: Bystander QR SOS
    fireEvent.keyDown(window, { key: '6' });
    fireEvent.click(await screen.findByRole('button', { name: /Pin Outside 150 m/i }, { timeout: 5000 }));
    expect(screen.getByText(/Blocked Outside 150 m Geofence/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pin Inside 150 m/i }));
    expect(screen.getByText(/Send Bystander Corroboration/i)).toBeTruthy();

    // Tab 7: Protection Analytics
    fireEvent.keyDown(window, { key: '7' });
    expect(
      await screen.findByText(/Anonymized Vehicle Protection Score/i, {}, { timeout: 5000 }),
    ).toBeTruthy();

    // Tab 8: Impact & Business
    fireEvent.keyDown(window, { key: '8' });
    expect((await screen.findAllByText(/Rs 4,080/i, {}, { timeout: 5000 })).length).toBeGreaterThan(0);
    expect(screen.getByText(/Rs 2,000–2,500/i)).toBeTruthy();
    expect(screen.getByText(/Limitations & Honest Assumptions/i)).toBeTruthy();

    // Collapse & Expand sidebar via `[`
    fireEvent.keyDown(window, { key: '[' });
    expect(useVexoraStore.getState().sidebarOpen).toBe(false);
    fireEvent.keyDown(window, { key: '[' });
    expect(useVexoraStore.getState().sidebarOpen).toBe(true);
  });

  it('supports City Switching, Demo Mode, and Reset', { timeout: 15000 }, async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<App />);
    await enterConsoleAsJudge();

    const select = (await screen.findByLabelText(/Select City/i, {}, { timeout: 10000 })) as HTMLSelectElement;

    // City switch
    fireEvent.change(select, { target: { value: 'chennai' } });
    expect(useVexoraStore.getState().cityId).toBe('chennai');

    // Demo mode
    fireEvent.click(screen.getByRole('button', { name: /Demo Mode/i }));
    expect(useVexoraStore.getState().demoModeActive).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(17000);
    });
    expect(useVexoraStore.getState().crashTriggered).toBe(true);

    // Reset
    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(useVexoraStore.getState().demoModeActive).toBe(false);
    expect(useVexoraStore.getState().crashTriggered).toBe(false);
    vi.useRealTimers();
  });
});
