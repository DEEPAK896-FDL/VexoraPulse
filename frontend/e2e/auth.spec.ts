import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '..', 'docs', 'screenshots');
const MOCK_URL = 'https://mock.supabase.co';
const MOCK_USER = {
  id: '00000000-0000-4000-8000-000000000101',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'operator@vexorapulse.in',
};

test.describe('VexoraPulse Auth & Role Views', () => {
  test('shows "Auth not configured" when env vars are missing, allows Judge Demo, and protects /console', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Protected /console redirects to AuthPage
    await page.goto('/console');
    await expect(page.getByText('Auth not configured')).toBeVisible();

    // Judge Demo works even without Supabase env vars
    await page.getByRole('button', { name: /Continue as Judge/i }).click();
    await expect(page.getByTestId('role-badge')).toContainText('JUDGE DEMO');
    await expect(page.getByRole('button', { name: /1\. Decision Lab/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /8\. Impact & Business/i })).toBeVisible();

    // Public /sos never requires login
    await page.goto('/sos?bike=TN37-VP-104&city=coimbatore');
    await expect(page.getByText('No-Install Bystander SOS')).toBeVisible();
  });

  test('completes signup flow (Email -> OTP paste -> wrong/expired code -> resend countdown -> Set Password -> Profile -> Sign Out)', async ({
    page,
  }) => {
    await page.addInitScript((url) => {
      (window as unknown as { __VEXORA_SUPABASE__?: { url: string; anonKey: string } }).__VEXORA_SUPABASE__ = {
        url,
        anonKey: 'mock-publishable-anon-key',
      };
    }, MOCK_URL);

    let savedProfile: { id: string; full_name: string; role: string } | null = null;

    await page.route(`${MOCK_URL}/auth/v1/**`, async (route) => {
      const req = route.request();
      const url = req.url();

      if (url.includes('/otp')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({}),
        });
      }

      if (url.includes('/verify')) {
        const body = req.postDataJSON() as { token?: string };
        if (body.token === '000000') {
          return route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'otp_expired', message: 'Token has expired or is invalid' }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-access-jwt',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            user: MOCK_USER,
          }),
        });
      }

      if (url.includes('/user')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_USER),
        });
      }

      if (url.includes('/logout')) {
        return route.fulfill({ status: 204, body: '' });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.route(`${MOCK_URL}/rest/v1/profiles**`, async (route) => {
      const method = route.request().method();
      if (method === 'POST' || method === 'PATCH') {
        const body = route.request().postDataJSON() as {
          id: string;
          full_name: string;
          role: string;
        };
        savedProfile = Array.isArray(body) ? body[0] : body;
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify([savedProfile]),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(savedProfile),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/console');

    // Step 1: Email + capture login screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'auth-login-1440.png') });
    await page.getByPlaceholder('operator@vexorapulse.in').fill('operator@vexorapulse.in');
    await page.getByRole('button', { name: /Send Verification Code/i }).click();

    // Step 2: Code screen (60s resend countdown + wrong/expired code error + valid code)
    await expect(page.getByText(/Resend code in \d+s/)).toBeVisible();
    await page.getByLabel('Digit 1').fill('000000');
    await page.getByRole('button', { name: /Verify Code/i }).click();
    await expect(page.getByRole('alert')).toContainText(/expired/i);

    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: /Verify Code/i }).click();

    // Step 3: Set Password (strength meter + confirm)
    await page.getByPlaceholder('At least 8 characters').fill('VexoraPass1!');
    await expect(page.getByText('Strong')).toBeVisible();
    await page.getByPlaceholder('Re-enter password').fill('VexoraPass1!');
    await page.getByRole('button', { name: /Save Password & Continue/i }).click();

    // Step 4: Profile + Role selection (Rider -> tabs 1, 2, 6)
    await page.getByPlaceholder(/Karthik Sundaram/i).fill('Arun Kumar');
    await page.getByRole('radio', { name: /Two-Wheeler Rider/i }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'auth-roles-1440.png') });
    await page.getByRole('button', { name: /Enter VexoraPulse Console/i }).click();

    await expect(page.getByTestId('role-badge')).toContainText('RIDER');
    await expect(page.getByRole('button', { name: /1\. Decision Lab/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /2\. Black-Box Replay/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /6\. Bystander QR SOS/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /4\. Triage & ER Match/i })).toHaveCount(0);

    // Sign out
    await page.getByTestId('role-badge').click();
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page.getByRole('button', { name: /Continue as Judge/i })).toBeVisible();
  });

  for (const scenario of [
    {
      role: 'rider',
      label: 'Two-Wheeler Rider',
      badge: 'RIDER',
      expectedTabs: [1, 2, 6],
      hiddenTabs: [3, 4, 5, 7, 8],
    },
    {
      role: 'ambulance',
      label: '108 Ambulance Crew',
      badge: '108 CREW',
      expectedTabs: [4, 5],
      hiddenTabs: [1, 2, 3, 6, 7, 8],
    },
    {
      role: 'hospital_er',
      label: 'Hospital ER Desk',
      badge: 'ER DESK',
      expectedTabs: [4, 5],
      hiddenTabs: [1, 2, 3, 6, 7, 8],
    },
    {
      role: 'control_room',
      label: 'State Control Room',
      badge: 'CONTROL ROOM',
      expectedTabs: [1, 2, 3, 4, 5, 6, 7, 8],
      hiddenTabs: [],
    },
    {
      role: 'analyst',
      label: 'Highway Safety Analyst',
      badge: 'ANALYST',
      expectedTabs: [7, 8],
      hiddenTabs: [1, 2, 3, 4, 5, 6],
    },
  ]) {
    test(`enforces role-based tab visibility for ${scenario.role}`, async ({ page }) => {
      await page.addInitScript((url) => {
        (window as unknown as { __VEXORA_SUPABASE__?: { url: string; anonKey: string } }).__VEXORA_SUPABASE__ = {
          url,
          anonKey: 'mock-publishable-anon-key',
        };
      }, MOCK_URL);

      await page.route(`${MOCK_URL}/auth/v1/token**`, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-access-jwt',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            user: MOCK_USER,
          }),
        }),
      );

      await page.route(`${MOCK_URL}/rest/v1/profiles**`, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ full_name: scenario.label, role: scenario.role }),
        }),
      );

      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/console');
      await page.getByRole('button', { name: 'Sign In' }).click();
      await page.getByPlaceholder('operator@vexorapulse.in').fill('operator@vexorapulse.in');
      await page.getByPlaceholder('Minimum 8 characters').fill('VexoraPass1!');
      await page.locator('form').getByRole('button', { name: 'Sign In' }).click();

      await expect(page.getByTestId('role-badge')).toContainText(scenario.badge);

      for (const tabId of scenario.expectedTabs) {
        await expect(page.locator(`nav[aria-label="Sidebar Tabs"] button[aria-label^="${tabId}."]`)).toBeVisible();
      }
      for (const tabId of scenario.hiddenTabs) {
        await expect(page.locator(`nav[aria-label="Sidebar Tabs"] button[aria-label^="${tabId}."]`)).toHaveCount(0);
      }
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `role-${scenario.role.replace('_', '-')}-1440.png`),
      });
    });
  }
});
