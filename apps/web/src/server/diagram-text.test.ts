import { describe, expect, it } from 'vitest';
import type { Diagram } from '@thp/domain';
import { diagramFromText, diagramText, drawable, newDiagramText } from './diagram-text.ts';

const diagrams: readonly Diagram[] = [
  {
    kind: 'fraction',
    shape: 'bar',
    fractions: [
      { shaded: 3, parts: 4 },
      { shaded: 1, parts: 2 },
    ],
  },
  { kind: 'number_line', from: -1, to: 1, step: 0.5, points: [{ at: 0.5, label: 'one half' }] },
  {
    kind: 'bar_chart',
    bars: [
      { label: 'Cats', value: 4 },
      { label: 'Dogs', value: 2.5 },
    ],
  },
  { kind: 'shapes', shapes: [{ shape: 'hexagon', label: '6 sides' }] },
  {
    kind: 'timeline',
    events: [
      { when: '1969', what: 'Moon: landing' },
      { when: '1990', what: 'x' },
    ],
  },
  { kind: 'cycle', steps: ['Rain', 'River'] },
  { kind: 'process', steps: ['Read', 'Solve'] },
];

describe('a diagram as a teacher writes it', () => {
  it.each(diagrams)('comes back the same from its boxes: $kind', (diagram) => {
    expect(diagramFromText(diagramText(diagram))).toEqual(diagram);
  });

  it('reads one item on each line, with spaces, blank lines, a comma or a Chinese colon', () => {
    const lines = (kind: Diagram['kind'], text: string) =>
      drawable(diagramFromText({ ...newDiagramText(kind), lines: text }));
    expect(lines('fraction', ' 3 / 4 \n\n1/2')).toMatchObject({
      fractions: [
        { shaded: 3, parts: 4 },
        { shaded: 1, parts: 2 },
      ],
    });
    expect(lines('bar_chart', '猫：4\n狗: 2,5')).toMatchObject({
      bars: [
        { label: '猫', value: 4 },
        { label: '狗', value: 2.5 },
      ],
    });
    expect(lines('number_line', '0.25')).toMatchObject({ points: [{ at: 0.25, label: '0.25' }] });
  });

  it('cannot be drawn while something is missing', () => {
    for (const kind of [
      'fraction',
      'bar_chart',
      'shapes',
      'timeline',
      'cycle',
      'process',
    ] as const) {
      expect(drawable(diagramFromText(newDiagramText(kind)))).toBeNull();
    }
    const half = { ...newDiagramText('fraction'), lines: '3/' };
    expect(drawable(diagramFromText(half))).toBeNull();
    expect(drawable(diagramFromText({ ...newDiagramText('number_line'), step: '' }))).toBeNull();
    // An empty number line needs no points.
    expect(drawable(diagramFromText(newDiagramText('number_line')))).not.toBeNull();
  });
});
