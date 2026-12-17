/** Where a growth line's results and reference lines fall in its SVG box (100% at the top). */
export interface GrowthChart<P> {
  readonly points: readonly (P & { readonly x: number; readonly y: number })[];
  /** An SVG path through the points; empty with fewer than two. */
  readonly path: string;
  /** The level cut-offs as horizontal reference lines. */
  readonly cutoffs: readonly { readonly percent: number; readonly y: number }[];
}

const cutoffPercents = [70, 80] as const;

export function growthChart<P extends { readonly percent: number }>(
  results: readonly P[],
  box: { readonly width: number; readonly height: number; readonly pad: number },
): GrowthChart<P> {
  const inner = { width: box.width - 2 * box.pad, height: box.height - 2 * box.pad };
  const yOf = (percent: number) =>
    Math.round(box.pad + inner.height * (1 - Math.min(100, Math.max(0, percent)) / 100));
  const xOf = (index: number) =>
    results.length === 1
      ? box.width / 2
      : Math.round(box.pad + (inner.width * index) / (results.length - 1));
  const points = results.map((result, index) => ({
    ...result,
    x: xOf(index),
    y: yOf(result.percent),
  }));
  return {
    points,
    path:
      points.length < 2
        ? ''
        : points.map((p, i) => `${i === 0 ? 'M' : 'L'}${String(p.x)} ${String(p.y)}`).join(' '),
    cutoffs: cutoffPercents.map((percent) => ({ percent, y: yOf(percent) })),
  };
}
