import type { ReactNode } from 'react';
import {
  numberLineTicks,
  numberStride,
  type Diagram,
  type DiagramKind,
  type PlainShape,
} from '@thp/domain';

// Diagrams of a lesson, drawn from their checked numbers and words. Lines and labels take the
// page's own colors, so they read on a dark screen, a light one and on paper. Words are page text
// wherever they can be, so they stay readable on a small phone.

type Of<K extends DiagramKind> = Extract<Diagram, { kind: K }>;

const point = (cx: number, cy: number, r: number, turn: number): string => {
  const angle = (turn - 0.25) * 2 * Math.PI;
  return `${(cx + r * Math.cos(angle)).toFixed(2)} ${(cy + r * Math.sin(angle)).toFixed(2)}`;
};

/** A slice of a circle, from one share of a turn to another. */
const slice = (from: number, to: number): string =>
  `M50 50 L${point(50, 50, 46, from)} A46 46 0 ${to - from > 0.5 ? '1' : '0'} 1 ${point(50, 50, 46, to)} Z`;

function CircleFraction({ shaded, parts }: { readonly shaded: number; readonly parts: number }) {
  return (
    <svg viewBox="0 0 100 100" className="dg-circle">
      {parts === 1 ? (
        <circle cx="50" cy="50" r="46" className={shaded > 0 ? 'dg-on' : 'dg-off'} />
      ) : (
        Array.from({ length: parts }, (_, i) => (
          <path
            key={i}
            d={slice(i / parts, (i + 1) / parts)}
            className={i < shaded ? 'dg-on' : 'dg-off'}
          />
        ))
      )}
    </svg>
  );
}

function BarFraction({ shaded, parts }: { readonly shaded: number; readonly parts: number }) {
  const width = 236 / parts;
  return (
    <svg viewBox="0 0 240 60" className="dg-bar">
      {Array.from({ length: parts }, (_, i) => (
        <rect
          key={i}
          x={2 + i * width}
          y="2"
          width={width}
          height="56"
          className={i < shaded ? 'dg-on' : 'dg-off'}
        />
      ))}
    </svg>
  );
}

function Fractions({ diagram }: { readonly diagram: Of<'fraction'> }) {
  const Shape = diagram.shape === 'circle' ? CircleFraction : BarFraction;
  return (
    <div className="dg-row">
      {diagram.fractions.map(({ shaded, parts }, i) => (
        <div key={i} className="dg-item">
          <Shape shaded={shaded} parts={parts} />
          <span className="dg-fraction">
            <span>{shaded}</span>
            <span>{parts}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

const lineStart = 30;
const lineEnd = 610;
/** Labels longer than this go in a list under the line, so they never run into each other. */
const shortLabel = 5;
const mostNumbers = 7;

function NumberLine({ diagram }: { readonly diagram: Of<'number_line'> }) {
  const { from, to, points } = diagram;
  const ticks = numberLineTicks(diagram);
  const x = (at: number) => lineStart + ((at - from) / (to - from)) * (lineEnd - lineStart);
  const every = numberStride(ticks.length, mostNumbers);
  // The end always has its number, and no other number sits right beside it.
  const last = ticks.length - 1;
  const isNumbered = (i: number) => i === last || (i % every === 0 && last - i >= every);
  const inList = points.some(({ label }) => label.length > shortLabel);
  return (
    <div className="dg-stack">
      <svg viewBox="0 0 640 130" className="dg-line">
        <path d={`M${String(lineStart - 18)} 72 H${String(lineEnd + 18)}`} className="dg-axis" />
        {ticks.map((tick, i) => (
          <g key={tick}>
            <path
              d={`M${String(x(tick))} ${isNumbered(i) ? '60' : '65'} V${isNumbered(i) ? '84' : '79'}`}
              className="dg-axis"
            />
            {isNumbered(i) ? (
              <text x={x(tick)} y="120" className="dg-number">
                {tick}
              </text>
            ) : null}
          </g>
        ))}
        {points.map(({ at, label }, i) => (
          <g key={i}>
            <circle cx={x(at)} cy="72" r="10" className="dg-dot" />
            <text x={x(at)} y="44" className="dg-number dg-point">
              {inList ? String.fromCharCode(65 + i) : label}
            </text>
          </g>
        ))}
      </svg>
      {inList ? (
        <ul className="dg-key">
          {points.map(({ label }, i) => (
            <li key={i}>
              <strong>{String.fromCharCode(65 + i)}</strong> {label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function BarChart({ diagram }: { readonly diagram: Of<'bar_chart'> }) {
  const most = Math.max(...diagram.bars.map(({ value }) => value));
  return (
    <div className="dg-chart">
      {diagram.bars.map(({ label, value }, i) => (
        <div key={i} className="dg-chart-row">
          <span className="dg-chart-label">{label}</span>
          <span className="dg-chart-track">
            <span
              className="dg-chart-bar"
              style={{ inlineSize: `${String((value / most) * 100)}%` }}
            />
          </span>
          <span className="dg-chart-value">{value}</span>
        </div>
      ))}
    </div>
  );
}

const polygon = (sides: number): string =>
  Array.from({ length: sides }, (_, i) =>
    point(60, 60, 50, i / sides + (sides % 2 === 0 ? 0.5 / sides : 0)).replace(' ', ','),
  ).join(' ');

const shapePoints: Readonly<Record<Exclude<PlainShape, 'circle'>, string>> = {
  triangle: polygon(3),
  right_triangle: '20,15 20,105 105,105',
  square: '18,18 102,18 102,102 18,102',
  rectangle: '6,30 114,30 114,90 6,90',
  parallelogram: '34,30 116,30 86,90 4,90',
  trapezoid: '34,30 86,30 114,90 6,90',
  pentagon: polygon(5),
  hexagon: polygon(6),
  octagon: polygon(8),
};

function Shapes({ diagram }: { readonly diagram: Of<'shapes'> }) {
  return (
    <div className="dg-row">
      {diagram.shapes.map(({ shape, label }, i) => (
        <div key={i} className="dg-item">
          <svg viewBox="0 0 120 120" className="dg-circle">
            {shape === 'circle' ? (
              <circle cx="60" cy="60" r="50" className="dg-shape" />
            ) : (
              <polygon points={shapePoints[shape]} className="dg-shape" />
            )}
          </svg>
          <span className="dg-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

function Timeline({ diagram }: { readonly diagram: Of<'timeline'> }) {
  return (
    <ol className="dg-timeline">
      {diagram.events.map(({ when, what }, i) => (
        <li key={i}>
          <strong>{when}</strong> <span>{what}</span>
        </li>
      ))}
    </ol>
  );
}

/** The steps around a ring by number, and what each one is beside it. */
function Cycle({ diagram }: { readonly diagram: Of<'cycle'> }) {
  const { steps } = diagram;
  const gap = 0.055;
  return (
    <div className="dg-cycle">
      <svg viewBox="0 0 200 200" className="dg-ring">
        {steps.map((_, i) => {
          const from = i / steps.length + gap;
          const to = (i + 1) / steps.length - gap;
          const [tipX = 0, tipY = 0] = point(100, 100, 76, to).split(' ').map(Number);
          return (
            <g key={i}>
              <path
                d={`M${point(100, 100, 76, from)} A76 76 0 0 1 ${point(100, 100, 76, to)}`}
                className="dg-arc"
              />
              <path
                d="M-7 -6 L4 0 L-7 6 Z"
                className="dg-tip"
                transform={`translate(${String(tipX)} ${String(tipY)}) rotate(${String(to * 360)})`}
              />
            </g>
          );
        })}
        {steps.map((_, i) => {
          const [cx = 0, cy = 0] = point(100, 100, 76, i / steps.length)
            .split(' ')
            .map(Number);
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="17" className="dg-dot" />
              <text x={cx} y={cy + 7} className="dg-count">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <ol className="dg-steps">
        {steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
    </div>
  );
}

function Process({ diagram }: { readonly diagram: Of<'process'> }) {
  return (
    <ol className="dg-steps dg-process">
      {diagram.steps.map((step, i) => (
        <li key={i}>{step}</li>
      ))}
    </ol>
  );
}

const views: { readonly [K in DiagramKind]: (diagram: Of<K>) => ReactNode } = {
  fraction: (diagram) => <Fractions diagram={diagram} />,
  number_line: (diagram) => <NumberLine diagram={diagram} />,
  bar_chart: (diagram) => <BarChart diagram={diagram} />,
  shapes: (diagram) => <Shapes diagram={diagram} />,
  timeline: (diagram) => <Timeline diagram={diagram} />,
  cycle: (diagram) => <Cycle diagram={diagram} />,
  process: (diagram) => <Process diagram={diagram} />,
};

/** A diagram as one picture; `alt` says what it shows to someone who can't see it. */
export function DiagramView(props: { readonly diagram: Diagram; readonly alt: string }) {
  const view = views[props.diagram.kind] as (diagram: Diagram) => ReactNode;
  return (
    <div className="diagram" role="img" aria-label={props.alt}>
      {view(props.diagram)}
    </div>
  );
}
