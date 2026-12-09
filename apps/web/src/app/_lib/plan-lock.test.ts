import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// When a school's trial or plan ends, the whole app closes except choosing a plan, downloading or
// deleting the school's data, and confirming an email. `requireUser` sends everyone else to the
// plans page; a page or action that skips it says `needsAccess: false`, and must be listed here.

const appDir = fileURLToPath(new URL('..', import.meta.url));

const openAfterPlanEnds = [
  '[locale]/app/layout.tsx',
  '[locale]/app/billing/page.tsx',
  '[locale]/app/settings/page.tsx',
  '[locale]/billing/local-checkout/page.tsx',
  '_lib/actions.ts',
  '_lib/confirm-email-actions.ts',
  '_lib/school-deletion-actions.ts',
  'api/school-export/route.ts',
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/u.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
  });
}

const files = sourceFiles(appDir).map((path) => ({
  name: relative(appDir, path).replaceAll('\\', '/'),
  text: readFileSync(path, 'utf8'),
}));

describe('the app once a trial or plan has ended', () => {
  it('stays open only for choosing a plan and downloading or deleting the data', () => {
    const open = files.filter((f) => f.text.includes('needsAccess: false')).map((f) => f.name);
    expect(open.sort()).toEqual([...openAfterPlanEnds].sort());
  });

  it('opens no teacher page without checking the plan', () => {
    const pages = files.filter(
      (f) => f.name.startsWith('[locale]/app/') && /\/(page\.tsx|route\.ts)$/u.test(f.name),
    );
    expect(pages.length).toBeGreaterThan(50);
    expect(pages.filter((f) => !f.text.includes('requireUser(')).map((f) => f.name)).toEqual([]);
  });

  it('lets the open actions only pay, confirm an email, or delete', () => {
    const actions = files.find((f) => f.name === '_lib/actions.ts')?.text ?? '';
    const openActions = actions
      .split(/^export async function /mu)
      .filter((part) => part.includes('needsAccess: false'))
      .map((part) => part.slice(0, part.indexOf('(')));
    expect(openActions).toEqual(['upgradeAction', 'manageBillingAction', 'payLocalCheckoutAction']);
  });
});
