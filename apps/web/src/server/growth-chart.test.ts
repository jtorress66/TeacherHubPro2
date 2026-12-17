import { describe, expect, it } from 'vitest';
import { growthChart } from './growth-chart.ts';

const point = (percent: number) => ({ percent, title: `Quiz ${String(percent)}` });

describe('a growth line’s drawing', () => {
  it('spreads the results evenly left to right and puts 100% at the top', () => {
    const chart = growthChart([point(40), point(70), point(100)], {
      width: 300,
      height: 100,
      pad: 10,
    });

    expect(chart.points.map((p) => [p.x, p.y])).toEqual([
      [10, 58],
      [150, 34],
      [290, 10],
    ]);
    expect(chart.path).toBe('M10 58 L150 34 L290 10');
  });

  it('draws the 70% and 80% cut-offs as reference lines', () => {
    const chart = growthChart([point(50), point(60)], { width: 300, height: 100, pad: 10 });
    expect(chart.cutoffs).toEqual([
      { percent: 70, y: 34 },
      { percent: 80, y: 26 },
    ]);
  });

  it('centres a single result and draws no line', () => {
    const chart = growthChart([point(90)], { width: 300, height: 100, pad: 10 });
    expect(chart.points.map((p) => [p.x, p.y])).toEqual([[150, 18]]);
    expect(chart.path).toBe('');
  });
});
