'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import type { LeaderPriority } from '../server/school-leaders.ts';

/** A leader picks a priority and sees what answers it: a sentence and the real screen. */
export function PriorityExplorer(props: {
  readonly label: string;
  readonly priorities: readonly LeaderPriority[];
  readonly width: number;
  readonly height: number;
}) {
  const { priorities } = props;
  const [open, setOpen] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = priorities[open];
  if (current === undefined) return null;

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const next = (index + move + priorities.length) % priorities.length;
    setOpen(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="priorities">
      <div
        className="priority-tabs"
        role="tablist"
        aria-label={props.label}
        aria-orientation="vertical"
      >
        {priorities.map(({ id, title }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`priority-${id}`}
            aria-controls="priority-panel"
            aria-selected={index === open}
            tabIndex={index === open ? 0 : -1}
            onClick={() => {
              setOpen(index);
            }}
            onKeyDown={(event) => {
              onKey(event, index);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div
        className="priority-panel"
        role="tabpanel"
        id="priority-panel"
        aria-labelledby={`priority-${current.id}`}
      >
        <p>{current.text}</p>
        <img
          key={current.id}
          src={current.src}
          alt={current.alt}
          width={props.width}
          height={props.height}
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>
  );
}
