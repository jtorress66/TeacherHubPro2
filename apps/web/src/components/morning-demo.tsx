'use client';

import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import type { MorningText } from '../server/morning-text.ts';

const toGrade = 12;

/**
 * One morning in the Command Center, to click through: today's classes, what to grade, who may
 * need help, that student's page, what comes next, and attendance at the bell. Everything in it is made up.
 */
export function MorningDemo({ text }: { readonly text: MorningText }) {
  const [step, setStep] = useState(0);
  // The first class's attendance, which the visitor takes when the bell rings.
  const [taken, setTaken] = useState(false);
  const done = taken ? 1 : 0;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const current = text.steps[step];
  if (current === undefined) return null;

  /** Moves on from a button inside the panel: the new screen takes the focus the button had. */
  const goTo = (next: number) => {
    setStep(next);
    panel.current?.focus({ preventScroll: true });
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const next = (index + move + text.steps.length) % text.steps.length;
    setStep(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="morning">
      <div
        className="morning-steps"
        role="tablist"
        aria-label={text.stepsLabel}
        aria-orientation="vertical"
      >
        {text.steps.map(({ id, time, title }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`morning-tab-${id}`}
            aria-controls="morning-panel"
            aria-selected={index === step}
            tabIndex={index === step ? 0 : -1}
            className={index < step ? 'morning-step is-past' : 'morning-step'}
            onClick={() => {
              setStep(index);
            }}
            onKeyDown={(event) => {
              onKey(event, index);
            }}
          >
            <span className="morning-time">{time}</span>
            <span className="morning-step-title">{title}</span>
          </button>
        ))}
      </div>

      <div
        className="morning-screen"
        role="tabpanel"
        id="morning-panel"
        aria-labelledby={`morning-tab-${current.id}`}
        ref={panel}
        tabIndex={-1}
      >
        <p className="morning-now" aria-hidden="true">
          {current.title}
        </p>
        <p className="morning-say">{current.text}</p>
        <div key={current.id} className="morning-view" data-testid={`morning-${current.id}`}>
          {current.id === 'today' ? (
            <>
              <p className="morning-welcome">{text.welcome}</p>
              <dl className="morning-stats">
                <div>
                  <dt>{text.statClasses}</dt>
                  <dd>{text.classes.length}</dd>
                </div>
                <div>
                  <dt>{text.statAttendance}</dt>
                  <dd>0 / {text.classes.length}</dd>
                </div>
                <div>
                  <dt>{text.statToGrade}</dt>
                  <dd>{toGrade}</dd>
                </div>
              </dl>
              <h3>{text.today}</h3>
              <ul className="morning-list">
                {text.classes.map(({ name, detail }) => (
                  <li key={name}>
                    <span>
                      <b>{name}</b>
                      <small>{detail}</small>
                    </span>
                    <span className="morning-chip">{text.attendanceNotTaken}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {current.id === 'grade' ? (
            <>
              <h3>{text.toGrade}</h3>
              <ul className="morning-list">
                {text.work.map(({ title, className, detail, overdue }) => (
                  <li key={title}>
                    <span>
                      <b>{title}</b>
                      <small>
                        {className} · {detail}
                      </small>
                    </span>
                    {overdue ? <span className="morning-chip late">{text.overdue}</span> : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {current.id === 'help' ? (
            <>
              <h3>{text.atRisk}</h3>
              <ul className="morning-list">
                {text.students.map(({ name, className, why }, index) => (
                  <li key={name}>
                    <span>
                      <b>{name}</b>
                      <small>{className}</small>
                      <small className="morning-why">{why}</small>
                    </span>
                    {index === 0 ? (
                      <button
                        type="button"
                        className="button secondary"
                        aria-label={`${text.open}: ${name}`}
                        onClick={() => {
                          goTo(step + 1);
                        }}
                      >
                        {text.open}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {current.id === 'student' ? (
            <>
              <h3>Mateo R.</h3>
              <dl className="morning-stats">
                <div>
                  <dt>{text.average}</dt>
                  <dd>66%</dd>
                </div>
                <div>
                  <dt>{text.attendanceRate}</dt>
                  <dd>95%</dd>
                </div>
                <div>
                  <dt>{text.missing}</dt>
                  <dd>3</dd>
                </div>
              </dl>
              <div className="morning-note">
                <h4>{text.notes}</h4>
                <p>{text.note}</p>
              </div>
            </>
          ) : null}

          {current.id === 'ahead' ? (
            <>
              <p className="morning-ready">
                <span>{text.prepReady}</span>
                <span className="morning-chip">{text.review}</span>
              </p>
              <h3>{text.upcoming}</h3>
              <ul className="morning-list">
                {text.lessons.map(({ day, title, className }) => (
                  <li key={title}>
                    <span className="morning-day">{day}</span>
                    <span>
                      <b>{title}</b>
                      <small>{className}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {current.id === 'bell' ? (
            <>
              <dl className="morning-stats">
                <div>
                  <dt>{text.statAttendance}</dt>
                  <dd data-testid="morning-attendance">
                    {done} / {text.classes.length}
                  </dd>
                </div>
              </dl>
              <ul className="morning-list">
                {text.classes.slice(0, 1).map(({ name, detail }) => (
                  <li key={name}>
                    <span>
                      <b>{name}</b>
                      <small>{detail}</small>
                    </span>
                    {taken ? (
                      <span className="morning-chip ok">✓ {text.attendanceDone}</span>
                    ) : (
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                          setTaken(true);
                          panel.current?.focus({ preventScroll: true });
                        }}
                      >
                        {text.takeAttendance}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="morning-done" role="status">
                {taken ? `✓ ${text.done}` : ''}
              </p>
            </>
          ) : null}
        </div>

        <p className="morning-actions">
          {step < text.next.length ? (
            <button
              type="button"
              className="button accent"
              onClick={() => {
                goTo(step + 1);
              }}
            >
              {text.next[step]} <span aria-hidden="true">→</span>
            </button>
          ) : (
            <>
              <Link href={text.signupHref} className="button accent">
                {text.trial}
              </Link>
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setTaken(false);
                  goTo(0);
                }}
              >
                {text.again}
              </button>
            </>
          )}
        </p>
      </div>
      <p className="morning-sample">{text.sample}</p>
    </div>
  );
}
