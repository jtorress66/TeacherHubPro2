'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { drawingBoardSize } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { addPoint, hasRoom, startStroke, strokePoints, type Strokes } from './lesson-helpers.ts';

/**
 * A finger or mouse drawing board. It keeps strokes as numbers on a 1000 by 1000 board, within
 * the limits the server accepts, and sends them when the student taps Send.
 */
export function DrawingPad(props: {
  readonly locale: Locale;
  readonly disabled: boolean;
  readonly onSend: (strokes: Strokes) => void;
}) {
  const t = createTranslator(props.locale);
  const [strokes, setStrokes] = useState<Strokes>([]);
  const drawing = useRef(false);
  const full = !hasRoom(strokes);

  const pointOf = (event: PointerEvent<SVGSVGElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = (value: number, size: number) =>
      Math.min(drawingBoardSize, Math.max(0, Math.round((value / size) * drawingBoardSize)));
    return [scale(event.clientX - box.left, box.width), scale(event.clientY - box.top, box.height)];
  };

  const begin = (event: PointerEvent<SVGSVGElement>) => {
    if (props.disabled) return;
    const next = startStroke(strokes, pointOf(event));
    if (next === strokes) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    setStrokes(next);
  };

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return;
    setStrokes(addPoint(strokes, pointOf(event)));
  };

  const end = () => {
    drawing.current = false;
  };

  return (
    <div className="stack drawing-pad">
      <svg
        className="drawing-board"
        viewBox={`0 0 ${String(drawingBoardSize)} ${String(drawingBoardSize)}`}
        role="img"
        aria-label={t('lessons.drawHere')}
        data-testid="drawing-board"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
      >
        {strokes.map((stroke, index) => (
          <polyline key={index} points={strokePoints(stroke)} />
        ))}
      </svg>
      {full ? (
        <p className="muted" role="status">
          {t('lessons.drawingFull')}
        </p>
      ) : null}
      <div className="button-row">
        <button
          type="button"
          className="button accent large"
          disabled={props.disabled || strokes.length === 0}
          onClick={() => {
            props.onSend(strokes);
          }}
        >
          {t('lessons.send')}
        </button>
        <button
          type="button"
          className="button secondary"
          disabled={props.disabled || strokes.length === 0}
          onClick={() => {
            setStrokes([]);
          }}
        >
          {t('lessons.clear')}
        </button>
      </div>
    </div>
  );
}
