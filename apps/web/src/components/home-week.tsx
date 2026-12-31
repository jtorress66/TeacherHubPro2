'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { HomeWeekText } from '../server/home-learning.ts';

/** A made-up family's week: pick a day and see what each child learns, and when. */
export function HomeWeek({ text }: { readonly text: HomeWeekText }) {
  const [open, setOpen] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const day = text.days[open];
  if (day === undefined) return null;

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const next = (index + move + text.days.length) % text.days.length;
    setOpen(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="home-week">
      <div className="home-days" role="tablist" aria-label={text.daysLabel}>
        {text.days.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`home-day-${id}`}
            aria-controls="home-day"
            aria-selected={index === open}
            tabIndex={index === open ? 0 : -1}
            onClick={() => {
              setOpen(index);
            }}
            onKeyDown={(event) => {
              onKey(event, index);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className="home-children"
        role="tabpanel"
        id="home-day"
        aria-labelledby={`home-day-${day.id}`}
      >
        {text.children.map((child, index) => (
          <section key={child.name} className="home-child" aria-label={child.name}>
            <h3>{child.name}</h3>
            <ol key={day.id}>
              {day.children[index]?.lessons.map(({ time, kind, tone, title }) => (
                <li key={time}>
                  <span className="home-time">{time}</span>
                  <span>
                    <b>{title}</b>
                    <span className={`home-kind home-kind-${tone}`}>{kind}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="home-progress">
              <p>
                <b>{child.course}</b>
                <span>{child.progress}</span>
              </p>
              <span
                className="home-bar"
                aria-hidden="true"
                style={{ '--w': `${String(child.percent)}%` } as CSSProperties}
              />
            </div>
          </section>
        ))}
      </div>
      <p className="home-tip">{text.tip}</p>
      <p className="hint">{text.note}</p>
    </div>
  );
}
