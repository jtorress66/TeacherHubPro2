'use client';

import { useId, useRef, useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';

/** One standard the teacher can tick: its code, what it says, and an optional note (a course). */
export interface PickableCode {
  readonly code: string;
  readonly description: string;
  readonly note?: string | null;
}

/** Letters without accents, in lower case, so "fraccion" finds "fracción". */
const folded = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The codes in a box, split by commas or new lines. */
export const typedCodes = (box: HTMLInputElement | HTMLTextAreaElement | null): string[] =>
  (box?.value ?? '')
    .split(/[\n,]+/u)
    .map((code) => code.trim())
    .filter((code) => code !== '');

/**
 * "Choose codes": a dialog listing standards to tick and add to a text box, with a search box.
 * Codes typed by hand that the list doesn't have are kept; typing still works.
 */
export function CodesPicker(props: {
  readonly locale: Locale;
  /** The button's words, and its full name for screen readers. */
  readonly button: string;
  readonly buttonLabel: string;
  readonly title: string;
  readonly load: () => Promise<readonly PickableCode[]>;
  /** The id of the text box the codes go in. */
  readonly inputId: string;
  /** What to say when the list has no codes. */
  readonly empty: string;
  /** How the box separates codes: commas, or one per line. */
  readonly separator: ', ' | '\n';
}) {
  const t = createTranslator(props.locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const searchId = useId();
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [codes, setCodes] = useState<readonly PickableCode[]>([]);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const box = () =>
    document.getElementById(props.inputId) as HTMLInputElement | HTMLTextAreaElement | null;

  const open = () => {
    setTicked(new Set(typedCodes(box())));
    setSearch('');
    setState('loading');
    dialog.current?.showModal();
    props.load().then(
      (all) => {
        setCodes(all);
        setState('idle');
      },
      () => {
        setState('failed');
      },
    );
  };

  const add = () => {
    const input = box();
    if (input !== null) {
      const listed = new Set(codes.map((code) => code.code));
      // Keep codes typed by hand that are not in this list, then the ticked ones in list order.
      const kept = typedCodes(input).filter((code) => !listed.has(code));
      const chosen = codes.map((code) => code.code).filter((code) => ticked.has(code));
      input.value = [...kept, ...chosen].join(props.separator);
      // Tells the box's own listeners, which only hear typing.
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    dialog.current?.close();
  };

  const toggle = (code: string, on: boolean) => {
    const next = new Set(ticked);
    if (on) next.add(code);
    else next.delete(code);
    setTicked(next);
  };

  const words = folded(search).split(/\s+/u).filter(Boolean);
  const shown = codes.filter((code) => {
    const text = folded(`${code.code} ${code.note ?? ''} ${code.description}`);
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <button
        type="button"
        className="button secondary small-button"
        aria-label={props.buttonLabel}
        onClick={open}
      >
        {props.button}
      </button>
      <dialog ref={dialog} className="pr-picker card" aria-labelledby={titleId}>
        <h3 id={titleId}>{props.title}</h3>
        {state === 'loading' ? <p role="status">{t('planner.prLoading')}</p> : null}
        {state === 'failed' ? <p role="alert">{t('planner.prFailed')}</p> : null}
        {state === 'idle' && codes.length === 0 ? <p>{props.empty}</p> : null}
        {codes.length > 0 ? (
          <>
            <div className="field">
              <label htmlFor={searchId}>{t('planner.pickerSearch')}</label>
              <input
                id={searchId}
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                }}
              />
            </div>
            {shown.length === 0 ? <p role="status">{t('planner.pickerNoMatch')}</p> : null}
            <ul className="pr-codes">
              {shown.map((code) => (
                <li key={code.code}>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={ticked.has(code.code)}
                      onChange={(event) => {
                        toggle(code.code, event.target.checked);
                      }}
                    />{' '}
                    <span>
                      <strong>{code.code}</strong>
                      {code.note === undefined || code.note === null ? '' : ` (${code.note})`}{' '}
                      {code.description}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <p className="actions">
          <button type="button" className="button" onClick={add} disabled={codes.length === 0}>
            {t('planner.prAdd')}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              dialog.current?.close();
            }}
          >
            {t('planner.prClose')}
          </button>
        </p>
      </dialog>
    </>
  );
}
