import { checkDiagram, plainShapes, type Diagram, type DiagramKind } from '@thp/domain';

// How a teacher writes a diagram: a few boxes, with one item on each line. What they typed is
// turned into a diagram as they type; one that cannot be drawn yet is said so, never guessed.

/** A diagram's boxes as text. Each kind uses only some of them. */
export interface DiagramText {
  readonly kind: DiagramKind;
  /** Fractions, points, bars, events or steps, one on each line. */
  readonly lines: string;
  readonly shape: string;
  readonly from: string;
  readonly to: string;
  readonly step: string;
  readonly shapes: readonly { readonly shape: string; readonly label: string }[];
}

const blank: Omit<DiagramText, 'kind'> = {
  lines: '',
  shape: 'circle',
  from: '0',
  to: '1',
  step: '0.25',
  shapes: [{ shape: plainShapes[0], label: '' }],
};

/** An empty form for a kind of diagram, ready to fill in. */
export const newDiagramText = (kind: DiagramKind): DiagramText => ({ kind, ...blank });

const number = (text: string): number => {
  const trimmed = text.trim().replace(',', '.');
  return trimmed === '' ? Number.NaN : Number(trimmed);
};

const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

/** "Cats: 4" as its two sides; the full-width colon of Chinese works too. */
function sides(line: string): readonly [string, string] {
  const at = line.search(/[:：]/u);
  return at === -1 ? [line, ''] : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
}

type Writer = {
  readonly [K in DiagramKind]: {
    readonly write: (diagram: Extract<Diagram, { kind: K }>) => Partial<DiagramText>;
    readonly read: (text: DiagramText) => object;
  };
};

const steps = {
  write: (diagram: { readonly steps: readonly string[] }) => ({ lines: diagram.steps.join('\n') }),
  read: (text: DiagramText) => ({ steps: linesOf(text.lines) }),
};

const kinds: Writer = {
  fraction: {
    write: ({ shape, fractions }) => ({
      shape,
      lines: fractions.map(({ shaded, parts }) => `${String(shaded)}/${String(parts)}`).join('\n'),
    }),
    read: ({ shape, lines }) => ({
      shape,
      fractions: linesOf(lines).map((line) => {
        const [shaded = '', parts = ''] = line.split('/');
        return { shaded: number(shaded), parts: number(parts) };
      }),
    }),
  },
  number_line: {
    write: ({ from, to, step, points }) => ({
      from: String(from),
      to: String(to),
      step: String(step),
      lines: points.map(({ at, label }) => `${String(at)}: ${label}`).join('\n'),
    }),
    read: ({ from, to, step, lines }) => ({
      from: number(from),
      to: number(to),
      step: number(step),
      points: linesOf(lines).map((line) => {
        const [at, label] = sides(line);
        return { at: number(at), label: label === '' ? at : label };
      }),
    }),
  },
  bar_chart: {
    write: ({ bars }) => ({
      lines: bars.map(({ label, value }) => `${label}: ${String(value)}`).join('\n'),
    }),
    read: ({ lines }) => ({
      bars: linesOf(lines).map((line) => {
        const [label, value] = sides(line);
        return { label, value: number(value) };
      }),
    }),
  },
  shapes: {
    write: ({ shapes }) => ({ shapes }),
    read: ({ shapes }) => ({ shapes }),
  },
  timeline: {
    write: ({ events }) => ({
      lines: events.map(({ when, what }) => `${when}: ${what}`).join('\n'),
    }),
    read: ({ lines }) => ({
      events: linesOf(lines).map((line) => {
        const [when, what] = sides(line);
        return { when, what };
      }),
    }),
  },
  cycle: steps,
  process: steps,
};

/** A diagram in the boxes it is edited in. */
export const diagramText = (diagram: Diagram): DiagramText => ({
  ...newDiagramText(diagram.kind),
  ...(kinds[diagram.kind].write as (d: Diagram) => Partial<DiagramText>)(diagram),
});

/** What the boxes say, drawable or not: saving checks it, and says when it cannot be drawn. */
export const diagramFromText = (text: DiagramText): Diagram =>
  ({ kind: text.kind, ...kinds[text.kind].read(text) }) as Diagram;

/** The diagram when it can be drawn, or null. */
export function drawable(diagram: Diagram): Diagram | null {
  const checked = checkDiagram('diagram', diagram);
  return checked.ok ? checked.value : null;
}
