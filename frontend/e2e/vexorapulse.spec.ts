import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '..', 'docs', 'screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('VexoraPulse Live Browser E2E', () => {
  test('verifies landing Run Crash hero, Chain Strip, Decision Lab circuit, Triage cards, /sos route, and responsive 1440/1024/390 screenshots', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Landing Page checks
    await expect(page.getByText('Road Safety Hackathon · Tamil Nadu')).toBeVisible();
    await expect(page.getByText('The 60-Minute Chain.')).toBeVisible();
    await expect(page.getByText('No rider left waiting.')).toBeVisible();

    // Run Crash hero
    await page.getByRole('button', { name: /Run Crash/i }).click();
    await expect(page.getByText(/Crash Sequence Running/i)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'landing-1440.png'),
      fullPage: false,
    });

    // Enter Console via Judge Demo
    await page.getByRole('button', { name: /Enter Live Console/i }).first().click();
    await page.getByRole('button', { name: /Continue as Judge/i }).click();
    await expect(page.getByTestId('golden-hour-clock')).toHaveText('READY');
    await expect(page.getByLabel('7-Stage Emergency Chain Progress')).toBeVisible();

    // 2. Tab 1: Decision Lab circuit + presets
    await expect(page.getByText('Dual-Path Logic Circuit')).toBeVisible();
    await expect(page.getByRole('button', { name: /Enable simulated 85dB buzzer/i })).toBeVisible();

    await page.getByRole('button', { name: /Pothole/i }).click();
    await expect(page.getByText(/EVENT IGNORED/i)).toBeVisible();

    await page.getByRole('button', { name: /Slide\/Fall/i }).click();
    await expect(page.getByText(/85dB Handlebar Buzzer Active/i)).toBeVisible();
    await page.getByRole('button', { name: /I'm OK/i }).click();
    await expect(page.getByText(/alert cancelled, zero emergency dispatch/i)).toBeVisible();

    await page.getByRole('button', { name: /High-speed ejection/i }).click();
    await expect(page.getByText(/PATH B: IMMEDIATE CRASH ALERT/i)).toBeVisible();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'console-1440.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'decision-lab-1440.png') });

    // 3. Sidebar resize & keyboard shortcuts
    const separator = page.getByRole('separator', { name: /Resize sidebar/i });
    const box = await separator.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x - 80, box.y + box.height / 2);
      await page.mouse.up();
    }

    // Verify map container fills space (non-zero, no collapse)
    const mapBox1440 = await page.locator('.leaflet-container').boundingBox();
    expect(mapBox1440).not.toBeNull();
    expect(mapBox1440!.width).toBeGreaterThan(500);
    expect(mapBox1440!.height).toBeGreaterThan(500);

    await page.keyboard.press('[');
    await expect(page.getByRole('heading', { name: 'Decision Lab' })).toBeHidden();
    await page.keyboard.press('[');
    await expect(page.getByRole('heading', { name: 'Decision Lab' })).toBeVisible();

    // Tab 2: Black-Box Replay
    await page.keyboard.press('2');
    await expect(page.getByText(/15s RAM Buffer Frozen & Dumped to Flash/i)).toBeVisible();
    await page.getByLabel('Black-Box Replay Scrubber').fill('5');

    // Tab 3: Alert Cascade
    await page.keyboard.press('3');
    await page.getByRole('button', { name: /Dead Zone/i }).click();
    await expect(page.getByText('SMS_FALLBACK').first()).toBeVisible();
    await expect(page.getByText(/\/ 160 chars/)).toBeVisible();

    // Tab 4: Triage & ER Match
    await page.keyboard.press('4');
    await expect(page.getByText('Why this hospital')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'triage-1440.png') });

    await page.getByRole('button', { name: /Divert\/Full/i }).first().click();
    await expect(page.getByText(/Excluded: ER Divert\/Full override active/i)).toBeVisible();
    await page.getByRole('button', { name: /Fast-forward 4h/i }).click();
    await expect(page.getByText(/All hospitals excluded or expired/i)).toBeVisible();
    await page.getByTitle('Reset hospital heartbeats').click();
    await expect(page.getByText('Why this hospital')).toBeVisible();

    // Tab 5: Ambulance Dispatch
    await page.keyboard.press('5');
    await page.getByRole('button', { name: /Dispatch Nearest Ambulance/i }).click();
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: /Advance Dispatch Stage/i }).click();
    }
    await expect(page.getByText(/Golden Hour Clock stopped/i)).toBeVisible();

    // Tab 6: Bystander QR SOS (origin + /sos URL)
    await page.keyboard.press('6');
    await expect(page.getByText(/\/sos\?bike=/i)).toBeVisible();
    await page.getByRole('button', { name: /Pin Outside 150 m/i }).click();
    await expect(page.getByRole('button', { name: /Blocked Outside 150 m Geofence/i })).toBeDisabled();
    await page.getByRole('button', { name: /Pin Inside 150 m/i }).click();
    await page.getByRole('button', { name: /Send Bystander Corroboration/i }).click();
    await expect(page.getByText(/Bystander corroboration attached/i)).toBeVisible();

    // Tab 7: Protection Analytics + CSV export
    await page.keyboard.press('7');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export Anonymized Dataset/i }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('vexorapulse_corridor_data.csv');

    // Tab 8: Impact & Business
    await page.keyboard.press('8');
    await expect(page.getByText(/Rs 4,080/).first()).toBeVisible();

    // City switch + Reset
    const citySelect = page.getByLabel('Select City');
    await citySelect.selectOption('chennai');
    await expect(citySelect).toHaveValue('chennai');
    await citySelect.selectOption('coimbatore');
    await page.getByRole('button', { name: /Reset/i }).click();
    await expect(page.getByTestId('golden-hour-clock')).toHaveText('READY');

    // 1024px verification (no header wrap, map intact)
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.keyboard.press('1');
    await page.waitForTimeout(350);
    const mapBox1024 = await page.locator('.leaflet-container').boundingBox();
    expect(mapBox1024).not.toBeNull();
    expect(mapBox1024!.width).toBeGreaterThan(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'console-1024.png') });

    // 390px mobile bottom sheet verification
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(350);
    const mapBox390 = await page.locator('.leaflet-container').boundingBox();
    expect(mapBox390).not.toBeNull();
    expect(mapBox390!.height).toBeGreaterThan(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'console-390.png') });

    await page.getByRole('button', { name: /6\. QR SOS/i }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'bystander-qr-390.png') });

    // Public /sos route verification at 390px (Real GPS + collapsible Demo controls)
    await page.goto('/sos?bike=TN37-VP-104&city=coimbatore');
    await expect(page.getByText('No-Install Bystander SOS')).toBeVisible();
    await expect(page.getByRole('button', { name: /Use my real GPS/i })).toBeVisible();
    await page.getByText(/Demo controls/i).click();
    await expect(page.getByRole('button', { name: /Simulate Inside 150 m/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'public-sos-390.png') });

    const appErrors = consoleErrors.filter(
      (e) => !e.includes('tile.openstreetmap.org') && !e.includes('Failed to load resource'),
    );
    expect(appErrors).toEqual([]);
  });

  test('runs Demo Mode start-to-finish (90s autoplay) and stops Golden Hour Clock on arrival', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: /Run 90s Demo/i }).click();
    await expect(page.getByText(/90s Autoplay Demo · Synced/i)).toBeVisible();

    await expect(page.getByText(/Demo Complete/i)).toBeVisible({ timeout: 110_000 });
    await expect(page.getByText(/Golden Hour Clock stopped/i).first()).toBeVisible();
  });
});
