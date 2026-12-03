import { describe, expect, it } from 'vitest';
import { fittedSize, needsShrinking } from './shrink-picture.ts';

describe('fitting a cover picture', () => {
  it('scales a wide picture down to 1600 pixels across, keeping its shape', () => {
    expect(fittedSize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fittedSize(6000, 2000)).toEqual({ width: 1600, height: 533 });
  });

  it('leaves a picture that already fits as it is', () => {
    expect(fittedSize(1200, 630)).toEqual({ width: 1200, height: 630 });
  });

  it('shrinks a picture that is too wide or too heavy, and nothing else', () => {
    const limit = 2 * 1024 * 1024;
    expect(needsShrinking({ width: 1200, height: 630, bytes: 400_000 }, limit)).toBe(false);
    expect(needsShrinking({ width: 4000, height: 3000, bytes: 400_000 }, limit)).toBe(true);
    expect(needsShrinking({ width: 1200, height: 630, bytes: 3_000_000 }, limit)).toBe(true);
  });
});
