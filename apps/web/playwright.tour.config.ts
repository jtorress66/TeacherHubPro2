import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

/**
 * Retakes the /demo tour's screenshots (`pnpm tour:capture`). With TOUR_AI=claude the worker
 * drafts with real Claude and OpenAI draws the illustrations, which costs money: only when the owner asks (CI → "Retake tour").
 */
const claude = process.env.TOUR_AI === 'claude';
const servers = Array.isArray(base.webServer) ? base.webServer : [];

export default defineConfig({
  ...base,
  testDir: './e2e/tour',
  testIgnore: [],
  // Its own project: the base config's projects leave the tour folder out.
  projects: [{ name: 'tour', use: { ...devices['Desktop Chrome'] } }],
  workers: 1,
  // With real Claude a retry costs money and an hour is all the run has: a language that fails
  // is not taken again, and two failed languages mean something is wrong, so the run stops.
  retries: claude ? 0 : 1,
  maxFailures: claude ? 2 : 0,
  reporter: 'list',
  // A step that cannot happen fails in seconds instead of waiting out the whole run.
  use: { ...base.use, actionTimeout: 30_000 },
  webServer: servers.map((server) =>
    claude && server.name === 'Worker'
      ? { ...server, env: { ...server.env, LLM_PROVIDER: 'anthropic', PICTURE_PROVIDER: 'openai' } }
      : server,
  ),
});
