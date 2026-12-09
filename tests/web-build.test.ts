import { describe, expect, it } from 'vitest';
import config from '../apps/web/next.config.ts';

// Render's build machines allow 8 GB but report many CPUs, and Next.js starts one page-building
// worker per CPU. Without a cap the web build ran out of memory there (2026-12-09).
describe('web production build', () => {
  it('caps the page-building workers so the build fits in 8 GB on any machine', () => {
    expect(config.experimental?.cpus).toBeLessThanOrEqual(2);
  });

  it('lets webpack trade speed for memory', () => {
    expect(config.experimental?.webpackMemoryOptimizations).toBe(true);
  });
});
