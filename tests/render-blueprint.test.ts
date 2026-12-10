import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const blueprint = readFileSync(new URL('../render.yaml', import.meta.url), 'utf8');
const commands = [...blueprint.matchAll(/^\s+(\w+Command): (.+)$/gmu)].map((match) => ({
  key: match[1] ?? '',
  value: match[2] ?? '',
}));

// On 2026-12-09 Render's machines made /usr/bin read-only, and `corepack enable` (which writes
// its pnpm link there) stopped every build. `corepack pnpm …` runs the pinned pnpm without it.
describe('Render blueprint', () => {
  it('has build, pre-deploy and start commands', () => {
    expect(commands.length).toBeGreaterThanOrEqual(8);
  });

  it('runs the pinned pnpm through corepack without writing to the machine', () => {
    for (const { key, value } of commands) {
      expect(value, key).not.toContain('corepack enable');
      expect(value, key).toMatch(/^corepack pnpm /u);
    }
  });

  it('never leaves a bare pnpm for the machine’s own copy to run', () => {
    for (const { key, value } of commands) {
      expect(value.replaceAll('corepack pnpm', ''), key).not.toMatch(/\bpnpm\b/u);
    }
  });
});
