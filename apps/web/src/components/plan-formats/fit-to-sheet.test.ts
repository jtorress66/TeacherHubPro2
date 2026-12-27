import { describe, expect, it } from 'vitest';
import { sheetScale } from './fit-to-sheet.ts';

/** A page whose text takes `text` at full size, below `fixed` that never shrinks. */
const page = (fixed: number, text: number) => (scale: number) => fixed + text * scale * scale;

describe('the text size that keeps a printed page on one sheet', () => {
  it('stays at full size when everything fits', () => {
    expect(sheetScale(page(300, 600), 1000)).toBe(1);
  });

  it('shrinks no more than it takes to fit', () => {
    const height = page(300, 900);
    const scale = sheetScale(height, 1000) ?? 0;
    expect(scale).toBeGreaterThan(0);
    expect(height(scale)).toBeLessThanOrEqual(1000);
    expect(height(scale + 0.025)).toBeGreaterThan(1000);
  });

  it('is none when even the smallest readable text needs another sheet', () => {
    expect(sheetScale(page(300, 3000), 1000)).toBeNull();
  });
});
