import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const e2e = new URL('../apps/web/e2e/', import.meta.url);
const config = readFileSync(new URL('../apps/web/playwright.config.ts', import.meta.url), 'utf8');

/** The spec files that make their account the platform owner (the one OWNER_EMAIL address). */
const takingOwner = readdirSync(e2e)
  .filter((name) => name.endsWith('.spec.ts'))
  .filter((name) => readFileSync(new URL(name, e2e), 'utf8').includes('becomeOwner('))
  .sort();

/** The specs listed in playwright.config.ts's `ownerSpecs`, which run one at a time. */
const listed = [
  ...(/const ownerSpecs = \[([^\]]*)\]/u.exec(config)?.[1] ?? '').matchAll(/'([^']+)'/gu),
]
  .map((match) => match[1])
  .sort();

// On 2026-12-18 two specs ran in parallel in CI and one took the owner address from the other
// mid-test. Every spec that takes it runs in the one-worker `owner` project.
describe('E2E specs that take the owner address', () => {
  it('are found', () => {
    expect(takingOwner.length).toBeGreaterThanOrEqual(3);
  });

  it('all run one at a time in the owner project', () => {
    expect(listed).toEqual(takingOwner);
    expect(config).toMatch(/name: 'owner', testMatch: ownerSpecs, workers: 1/u);
    expect(config).toMatch(/name: 'chromium', testIgnore: ownerSpecs/u);
  });
});
