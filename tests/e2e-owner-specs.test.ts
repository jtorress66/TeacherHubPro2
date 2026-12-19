import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const e2e = new URL('../apps/web/e2e/', import.meta.url);
const text = readFileSync(new URL('../apps/web/playwright.config.ts', import.meta.url), 'utf8');
/** The config on one line, so prettier's line breaks don't matter. */
const config = text.replace(/\s+/gu, ' ');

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
    expect(config).toMatch(
      /name: 'owner', testMatch: ownerSpecs, testIgnore: notHere, workers: 1,/u,
    );
    expect(config).toMatch(/name: 'chromium', testIgnore: \[\.\.\.notHere, \.\.\.ownerSpecs\]/u);
  });

  // A project's testIgnore replaces the top-level one, so the parallel project must still skip
  // the Stripe, live-site and tour specs (each has its own config).
  it('leave the Stripe, live-site and tour specs to their own configs', () => {
    expect(config).toContain("const notHere = ['stripe/**', 'smoke/**', 'tour/**'];");
    expect(text).not.toMatch(/^ {2}testIgnore:/mu);
  });
});
