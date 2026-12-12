import { drawingBoardSize } from '@thp/domain';
import { strokePoints } from './lesson-helpers.ts';

/** A student's drawing, redrawn from its strokes (it is saved as numbers, never as a picture). */
export function DrawingPicture(props: {
  readonly strokes: readonly (readonly number[])[];
  readonly label: string;
}) {
  return (
    <svg
      className="drawing-picture"
      viewBox={`0 0 ${String(drawingBoardSize)} ${String(drawingBoardSize)}`}
      role="img"
      aria-label={props.label}
    >
      {props.strokes.map((stroke, index) => (
        <polyline key={index} points={strokePoints(stroke)} />
      ))}
    </svg>
  );
}
