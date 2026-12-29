import { describe, expect, it } from 'vitest';
import {
  checkDiagram,
  diagramKinds,
  numberLineTicks,
  numberStride,
  type Diagram,
} from './diagram.ts';

const good: Readonly<Record<(typeof diagramKinds)[number], Diagram>> = {
  fraction: { kind: 'fraction', shape: 'circle', fractions: [{ shaded: 3, parts: 4 }] },
  number_line: {
    kind: 'number_line',
    from: 0,
    to: 1,
    step: 0.25,
    points: [{ at: 0.5, label: '½' }],
  },
  bar_chart: {
    kind: 'bar_chart',
    bars: [
      { label: 'Cats', value: 4 },
      { label: 'Dogs', value: 0 },
    ],
  },
  shapes: { kind: 'shapes', shapes: [{ shape: 'hexagon', label: '6 sides' }] },
  timeline: {
    kind: 'timeline',
    events: [
      { when: '1776', what: 'Independence' },
      { when: '1787', what: 'The Constitution' },
    ],
  },
  cycle: { kind: 'cycle', steps: ['Evaporation', 'Condensation', 'Rain'] },
  process: { kind: 'process', steps: ['Read', 'Plan', 'Solve'] },
};

const code = (value: unknown) => {
  const checked = checkDiagram('d', value);
  return checked.ok ? 'ok' : checked.error.code;
};

describe('a diagram the app draws', () => {
  it.each(diagramKinds)('keeps a good %s as it is', (kind) => {
    expect(checkDiagram('d', good[kind])).toEqual({ ok: true, value: good[kind] });
  });

  it('refuses what it does not know', () => {
    expect(code(null)).toBe('invalid_format');
    expect(code('fraction')).toBe('invalid_format');
    expect(code({ kind: 'map' })).toBe('invalid_format');
  });

  it('never shades more parts than there are, or part of a part', () => {
    const fraction = (shaded: unknown, parts: unknown) =>
      code({ kind: 'fraction', shape: 'bar', fractions: [{ shaded, parts }] });
    expect(fraction(5, 4)).toBe('invalid_format');
    expect(fraction(1.5, 4)).toBe('invalid_format');
    expect(fraction(1, 0)).toBe('invalid_format');
    expect(fraction(1, 25)).toBe('invalid_format');
    expect(fraction(0, 4)).toBe('ok');
    expect(code({ kind: 'fraction', shape: 'star', fractions: [] })).toBe('invalid_format');
    expect(code({ kind: 'fraction', shape: 'bar', fractions: [] })).toBe('too_short');
  });

  it('draws a number line only when its marks land on both ends, with points on the line', () => {
    const line = (fields: object) =>
      code({ kind: 'number_line', from: 0, to: 10, step: 2, points: [], ...fields });
    expect(line({})).toBe('ok');
    expect(line({ points: undefined })).toBe('ok');
    expect(line({ step: 3 })).toBe('invalid_format');
    expect(line({ step: 0 })).toBe('invalid_format');
    expect(line({ from: 10 })).toBe('invalid_format');
    expect(line({ step: 0.1 })).toBe('too_long');
    expect(line({ points: [{ at: 11, label: 'x' }] })).toBe('invalid_format');
    expect(line({ points: [{ at: 1, label: ' ' }] })).toBe('invalid_format');
  });

  it('marks tenths without the noise of adding decimals', () => {
    expect(
      numberLineTicks({ kind: 'number_line', from: 0, to: 0.5, step: 0.1, points: [] }),
    ).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5]);
  });

  it('numbers a long line in round steps that land on both ends', () => {
    // -10 to 10 by ones counts by fives; 0 to 1 by tenths, by twos.
    expect(numberStride(21, 7)).toBe(5);
    expect(numberStride(11, 7)).toBe(2);
    expect(numberStride(5, 7)).toBe(1);
    expect(numberStride(25, 7)).toBe(4);
    // Nothing divides 23: the ends still fit.
    expect(numberStride(24, 7)).toBe(4);
  });

  it('needs bars with names and something to show', () => {
    const chart = (bars: unknown) => code({ kind: 'bar_chart', bars });
    expect(chart([{ label: 'A', value: 1 }])).toBe('too_short');
    expect(
      chart([
        { label: 'A', value: 0 },
        { label: 'B', value: 0 },
      ]),
    ).toBe('invalid_format');
    expect(
      chart([
        { label: 'A', value: -1 },
        { label: 'B', value: 2 },
      ]),
    ).toBe('invalid_format');
    expect(
      chart([
        { label: '', value: 1 },
        { label: 'B', value: 2 },
      ]),
    ).toBe('invalid_format');
    expect(chart(Array.from({ length: 11 }, () => ({ label: 'A', value: 1 })))).toBe('too_long');
  });

  it('needs known shapes, whole events and steps that fit', () => {
    expect(code({ kind: 'shapes', shapes: [{ shape: 'blob', label: 'x' }] })).toBe(
      'invalid_format',
    );
    expect(code({ kind: 'timeline', events: [{ when: '1776' }, { what: 'x' }] })).toBe(
      'invalid_format',
    );
    expect(code({ kind: 'cycle', steps: ['One'] })).toBe('too_short');
    expect(code({ kind: 'process', steps: ['One', 'x'.repeat(121)] })).toBe('invalid_format');
  });
});
