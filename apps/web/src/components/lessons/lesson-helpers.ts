import { maxDrawingPoints, maxDrawingStrokes } from '@thp/domain';

// Small pure helpers for the live lesson screens: drawing strokes and the results charts.

export type Strokes = readonly (readonly number[])[];

/** Points closer than this (in board units) to the last one are skipped, keeping drawings small. */
const minStep = 6;

const pointCount = (strokes: Strokes): number =>
  strokes.reduce((sum, stroke) => sum + stroke.length / 2, 0);

/** "x1,y1 x2,y2 …" for an SVG polyline; a single tap is drawn as a dot. */
export function strokePoints(stroke: readonly number[]): string {
  const pairs: string[] = [];
  for (let i = 0; i + 1 < stroke.length; i += 2) {
    pairs.push(`${String(stroke[i])},${String(stroke[i + 1])}`);
  }
  return pairs.length === 1 ? `${pairs[0] ?? ''} ${pairs[0] ?? ''}` : pairs.join(' ');
}

/** Whether the drawing has room for another point, within what the server accepts. */
export const hasRoom = (strokes: Strokes): boolean => pointCount(strokes) < maxDrawingPoints;

/** A new stroke where the finger lands; unchanged once the drawing is full. */
export function startStroke(strokes: Strokes, [x, y]: readonly [number, number]): Strokes {
  if (strokes.length >= maxDrawingStrokes || !hasRoom(strokes)) return strokes;
  return [...strokes, [x, y]];
}

/** The point added to the last stroke; unchanged when too close to the last point or full. */
export function addPoint(strokes: Strokes, [x, y]: readonly [number, number]): Strokes {
  const last = strokes.at(-1);
  if (last === undefined || !hasRoom(strokes)) return strokes;
  const lastX = last.at(-2) ?? x;
  const lastY = last.at(-1) ?? y;
  if (Math.hypot(x - lastX, y - lastY) < minStep) return strokes;
  return [...strokes.slice(0, -1), [...last, x, y]];
}

/** A count as a whole percentage of all answers. */
export const percentOf = (count: number, total: number): number =>
  total === 0 ? 0 : Math.round((count / total) * 100);

/** A word cloud word's size, from 1 (said once) to 2.5 (the most common word). */
export function wordScale(count: number, most: number): number {
  if (most <= 1) return 2.5;
  return Math.round((1 + ((count - 1) / (most - 1)) * 1.5) * 100) / 100;
}

const typingTags = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** Which way a key moves the live lesson: 1 forward, -1 back, 0 not at all (or while typing). */
export function slideStep(key: string, targetTag: string): -1 | 0 | 1 {
  if (typingTags.has(targetTag)) return 0;
  if (key === 'ArrowRight' || key === 'PageDown') return 1;
  if (key === 'ArrowLeft' || key === 'PageUp') return -1;
  return 0;
}
