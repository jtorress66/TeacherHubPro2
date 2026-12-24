import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { listsInBrowserCode } from './browser-code.ts';

const folder = mkdtempSync(join(tmpdir(), 'browser-code-'));
afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe('listsInBrowserCode', () => {
  it('names a standards list that would go to every browser, and its file', () => {
    expect(listsInBrowserCode(folder)).toEqual([]);
    mkdirSync(join(folder, 'static', 'chunks', 'app'), { recursive: true });
    writeFileSync(join(folder, 'static', 'chunks', 'forms.js'), 'const hint="TEKS.Math.3.4.B"');
    expect(listsInBrowserCode(folder)).toEqual([]);
    writeFileSync(
      join(folder, 'static', 'chunks', 'app', 'plans.js'),
      'const rows=[["TEKS.Math.3.4.A","math"]]',
    );
    expect(listsInBrowserCode(folder)).toEqual([
      expect.stringMatching(/^Texas \(app.plans\.js\)$/u),
    ]);
  });
});
