import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';

// Diagrams the app draws itself from a few checked numbers and words, so the parts, the marks and
// the labels are always exactly what the lesson says. The AI chooses what to show, or the teacher
// types it; nobody draws.

export const diagramKinds = [
  'fraction',
  'number_line',
  'bar_chart',
  'shapes',
  'timeline',
  'cycle',
  'process',
] as const;
export type DiagramKind = (typeof diagramKinds)[number];

export const fractionShapes = ['circle', 'bar'] as const;
export type FractionShape = (typeof fractionShapes)[number];

export const plainShapes = [
  'circle',
  'triangle',
  'right_triangle',
  'square',
  'rectangle',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'octagon',
] as const;
export type PlainShape = (typeof plainShapes)[number];

export type Diagram =
  | {
      readonly kind: 'fraction';
      readonly shape: FractionShape;
      readonly fractions: readonly { readonly shaded: number; readonly parts: number }[];
    }
  | {
      readonly kind: 'number_line';
      readonly from: number;
      readonly to: number;
      readonly step: number;
      readonly points: readonly { readonly at: number; readonly label: string }[];
    }
  | {
      readonly kind: 'bar_chart';
      readonly bars: readonly { readonly label: string; readonly value: number }[];
    }
  | {
      readonly kind: 'shapes';
      readonly shapes: readonly { readonly shape: PlainShape; readonly label: string }[];
    }
  | {
      readonly kind: 'timeline';
      readonly events: readonly { readonly when: string; readonly what: string }[];
    }
  | { readonly kind: 'cycle'; readonly steps: readonly string[] }
  | { readonly kind: 'process'; readonly steps: readonly string[] };

/** How much each diagram holds, so it stays readable on a phone. */
export const diagramLimits = {
  fractions: { min: 1, max: 4 },
  parts: { min: 1, max: 24 },
  ticks: 24,
  points: { min: 0, max: 8 },
  bars: { min: 2, max: 10 },
  shapes: { min: 1, max: 6 },
  events: { min: 2, max: 8 },
  steps: { min: 2, max: 8 },
  label: 40,
  sentence: 120,
} as const;

type Checked<T> = Result<T, ValidationError>;
type Fields = Readonly<Record<string, unknown>>;
interface Range {
  readonly min: number;
  readonly max: number;
}

const fieldsOf = (value: unknown): Fields =>
  typeof value === 'object' && value !== null ? (value as Fields) : {};

const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  (list as readonly unknown[]).includes(value);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isWhole = (value: unknown, { min, max }: Range): value is number =>
  isNumber(value) && Number.isInteger(value) && value >= min && value <= max;

/** Trimmed words, or null when there are none or too many. */
function words(value: unknown, maxLength: number): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text === '' || text.length > maxLength ? null : text;
}

/** Every entry read, or an error when one cannot be, or there are too few or too many. */
function every<T>(
  field: string,
  value: unknown,
  range: Range,
  read: (item: unknown) => T | null,
): Checked<T[]> {
  const items = listOf(value);
  if (items.length < range.min) return invalid(field, 'too_short');
  if (items.length > range.max) return invalid(field, 'too_long');
  const kept: T[] = [];
  for (const item of items) {
    const found = read(item);
    if (found === null) return invalid(field, 'invalid_format');
    kept.push(found);
  }
  return ok(kept);
}

function fraction(field: string, input: Fields): Checked<Diagram> {
  const { shape } = input;
  if (!isOneOf(fractionShapes, shape)) return invalid(field, 'invalid_format');
  const fractions = every(field, input.fractions, diagramLimits.fractions, (item) => {
    const { shaded, parts } = fieldsOf(item);
    return isWhole(parts, diagramLimits.parts) && isWhole(shaded, { min: 0, max: parts })
      ? { shaded, parts }
      : null;
  });
  return fractions.ok ? ok({ kind: 'fraction', shape, fractions: fractions.value }) : fractions;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

function numberLine(field: string, input: Fields): Checked<Diagram> {
  const { from, to, step } = input;
  if (!isNumber(from) || !isNumber(to) || !isNumber(step) || from >= to || step <= 0) {
    return invalid(field, 'invalid_format');
  }
  const ticks = (to - from) / step;
  // The last mark has to land on the end of the line.
  if (!near(ticks, Math.round(ticks))) return invalid(field, 'invalid_format');
  if (ticks > diagramLimits.ticks) return invalid(field, 'too_long');
  const points = every(field, input.points ?? [], diagramLimits.points, (item) => {
    const point = fieldsOf(item);
    const label = words(point.label, diagramLimits.label);
    return isNumber(point.at) && point.at >= from && point.at <= to && label !== null
      ? { at: point.at, label }
      : null;
  });
  return points.ok ? ok({ kind: 'number_line', from, to, step, points: points.value }) : points;
}

function barChart(field: string, input: Fields): Checked<Diagram> {
  const bars = every(field, input.bars, diagramLimits.bars, (item) => {
    const bar = fieldsOf(item);
    const label = words(bar.label, diagramLimits.label);
    return label !== null && isNumber(bar.value) && bar.value >= 0
      ? { label, value: bar.value }
      : null;
  });
  if (!bars.ok) return bars;
  // Bars of zero alone would draw nothing.
  return bars.value.some(({ value }) => value > 0)
    ? ok({ kind: 'bar_chart', bars: bars.value })
    : invalid(field, 'invalid_format');
}

function shapes(field: string, input: Fields): Checked<Diagram> {
  const found = every(field, input.shapes, diagramLimits.shapes, (item) => {
    const { shape, label } = fieldsOf(item);
    const name = words(label, diagramLimits.label);
    return isOneOf(plainShapes, shape) && name !== null ? { shape, label: name } : null;
  });
  return found.ok ? ok({ kind: 'shapes', shapes: found.value }) : found;
}

function timeline(field: string, input: Fields): Checked<Diagram> {
  const events = every(field, input.events, diagramLimits.events, (item) => {
    const event = fieldsOf(item);
    const when = words(event.when, diagramLimits.label);
    const what = words(event.what, diagramLimits.sentence);
    return when !== null && what !== null ? { when, what } : null;
  });
  return events.ok ? ok({ kind: 'timeline', events: events.value }) : events;
}

const steps =
  (kind: 'cycle' | 'process') =>
  (field: string, input: Fields): Checked<Diagram> => {
    const found = every(field, input.steps, diagramLimits.steps, (item) =>
      words(item, diagramLimits.sentence),
    );
    return found.ok ? ok({ kind, steps: found.value }) : found;
  };

/** Each kind's own rules; a new kind is a new entry. */
const checks: Readonly<Record<DiagramKind, (field: string, input: Fields) => Checked<Diagram>>> = {
  fraction,
  number_line: numberLine,
  bar_chart: barChart,
  shapes,
  timeline,
  cycle: steps('cycle'),
  process: steps('process'),
};

/** A diagram from anything the AI, a form or the database sent; never one that draws wrong. */
export function checkDiagram(field: string, value: unknown): Checked<Diagram> {
  const input = fieldsOf(value);
  return isOneOf(diagramKinds, input.kind)
    ? checks[input.kind](field, input)
    : invalid(field, 'invalid_format');
}

/** The steps people count in, the roundest first. */
const roundStrides = [1, 2, 5, 10, 3, 4, 6, 8, 12];

/**
 * How many marks apart the numbers under a line are, so at most `most` show: a stride that lands
 * on both ends and reads as counting (every 5 before every 4); for an odd count, whatever fits.
 */
export function numberStride(marks: number, most: number): number {
  const steps = marks - 1;
  const fits = (stride: number) => steps / stride <= most - 1;
  return (
    roundStrides.find((stride) => steps % stride === 0 && fits(stride)) ??
    Math.ceil(steps / (most - 1))
  );
}

/** The marks on a number line, in order, without the noise of adding decimals. */
export function numberLineTicks(line: Extract<Diagram, { kind: 'number_line' }>): number[] {
  const count = Math.round((line.to - line.from) / line.step);
  return Array.from({ length: count + 1 }, (_, i) =>
    Number((line.from + i * line.step).toFixed(6)),
  );
}
