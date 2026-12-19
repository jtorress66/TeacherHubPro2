import { defineConfig, devices } from '@playwright/test';

const port = 3100;
const realtimePort = 3200;
const ticketSecret = 'e2e-realtime-ticket-secret-0123456789';
const appUrl = `http://localhost:${String(port)}`;
/** The specs that make their account the platform owner (OWNER_EMAIL); keep this list in step. */
const ownerSpecs = ['owner.spec.ts', 'school-preview.spec.ts', 'school-trial.spec.ts'];
/** Specs with their own config (Stripe test mode, the live site, the demo tour). */
const notHere = ['stripe/**', 'smoke/**', 'tour/**'];
const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://teacherhub:teacherhub@localhost:5433/teacherhub';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  // Locally, one test at a time: parallel workers compete for CPU with the app and the worker.
  ...(process.env.CI ? {} : { workers: 1 }),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: appUrl,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: [...notHere, ...ownerSpecs],
      use: { ...devices['Desktop Chrome'] },
    },
    // These specs each take the one owner address (becomeOwner), so they run one at a time:
    // in parallel, one would take it from another mid-test.
    {
      name: 'owner',
      testMatch: ownerSpecs,
      testIgnore: notHere,
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: `pnpm start --port ${String(port)}`,
      url: `${appUrl}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      // The local stand-ins for Stripe and Google; the database comes from `pnpm db:up` (or CI).
      env: {
        DATABASE_URL: databaseUrl,
        APP_URL: appUrl,
        APP_ENV: 'test',
        BILLING_PROVIDER: 'local',
        LOCAL_BILLING_SECRET: 'e2e-local-billing-secret',
        GOOGLE_AUTH_PROVIDER: 'local',
        LOCAL_GOOGLE_SECRET: 'e2e-local-google-secret',
        REALTIME_URL: `http://localhost:${String(realtimePort)}`,
        REALTIME_TICKET_SECRET: ticketSecret,
        SUPER_ADMIN_SETUP_KEY: 'e2e-super-admin-setup-key',
        // The platform owner (only they make super admins); owner.spec.ts takes this address.
        OWNER_EMAIL: 'owner@e2e-owner.test',
        // The inbox webhook's signing secret; inbox.spec.ts signs with the same key.
        RESEND_INBOUND_SECRET: `whsec_${Buffer.from('e2e inbound signing key, 32 bytes').toString('base64')}`,
        // School systems over LTI, with the pretend course system at /test-lms.
        LTI_PROVIDER: 'local',
      },
    },
    {
      // Live games over WebSockets, sharing the ticket secret with the web app.
      name: 'Realtime',
      command: 'pnpm --filter @thp/realtime start',
      url: `http://localhost:${String(realtimePort)}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        DATABASE_URL: databaseUrl,
        APP_URL: appUrl,
        PORT: String(realtimePort),
        REALTIME_TICKET_SECRET: ticketSecret,
      },
    },
    {
      // The background worker, with the scripted stand-ins for Claude and the voice service.
      name: 'Worker',
      command: 'pnpm --filter @thp/worker start',
      wait: { stdout: /Worker started/ },
      stdout: 'pipe',
      timeout: 60_000,
      env: {
        DATABASE_URL: databaseUrl,
        LLM_PROVIDER: 'local',
        TTS_PROVIDER: 'local',
        MAIL_PROVIDER: 'local',
        APP_URL: appUrl,
        // Sends grades to the pretend course system, signing with the web app's tool key.
        LTI_PROVIDER: 'local',
      },
    },
  ],
});
