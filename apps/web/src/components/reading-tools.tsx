'use client';

import { createContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  choicesStore,
  readingChoicesKey,
  readingClasses,
  speechRate,
  type FontChoice,
  type ReadingChoices,
} from '../server/reading-choices.ts';

/** How fast read-aloud speaks on this page (slower when the student chose it). */
export const ReadingRate = createContext(1);

const fonts: readonly FontChoice[] = ['standard', 'easy', 'dyslexic'];
const switches = [
  ['largerText', 'support_larger_text'],
  ['highContrast', 'support_high_contrast'],
  ['readingRuler', 'support_reading_ruler'],
  ['slowerSpeech', 'support_slower_speech'],
  ['focusMode', 'support_focus_mode'],
] as const;

/** A band across the page that follows the pointer, or the focused field, to keep one line in view. */
function ReadingRuler() {
  const band = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const place = (y: number) => {
      if (band.current !== null) band.current.style.top = `${String(Math.max(0, y - 22))}px`;
    };
    const onPointer = (event: PointerEvent) => {
      place(event.clientY);
    };
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element) {
        const box = event.target.getBoundingClientRect();
        place(box.top + box.height / 2);
      }
    };
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('focusin', onFocus);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('focusin', onFocus);
    };
  }, []);
  return (
    <div ref={band} className="reading-ruler" aria-hidden="true" data-testid="reading-ruler" />
  );
}

/**
 * A student's pages as they choose to read them: letters, size and spacing, contrast, a reading
 * ruler, read-aloud speed and a quiet page. They start from the teacher's supports; the student's
 * own changes stay on their device and are never sent anywhere. In a live game (`onlyFor`) they last
 * for that player only, since the next student may use the same device.
 */
export function ReadingTools(props: {
  readonly locale: Locale;
  readonly start: ReadingChoices;
  /** The one player these choices are for; left out, they stay on the student's own device. */
  readonly onlyFor?: string;
  readonly children: ReactNode;
}) {
  const t = createTranslator(props.locale);
  const { start, onlyFor } = props;
  const [choices, setChoices] = useState(start);
  const store = useMemo(
    () =>
      onlyFor === undefined
        ? choicesStore(() => window.localStorage, readingChoicesKey)
        : choicesStore(() => window.sessionStorage, `${readingChoicesKey}.${onlyFor}`),
    [onlyFor],
  );

  useEffect(() => {
    setChoices(store.read(start));
  }, [store, start]);

  const choose = (next: ReadingChoices) => {
    setChoices(next);
    store.save(next);
  };

  return (
    <div className={readingClasses(choices)} data-testid="reading-tools">
      <details className="reading-panel">
        <summary>{t('skills.toolsOpen')}</summary>
        <div className="stack reading-panel-body">
          <p className="hint">{t('skills.toolsHint')}</p>
          <fieldset className="reading-fonts">
            <legend>{t('skills.toolsFont')}</legend>
            {fonts.map((font) => (
              <label key={font} className={`checkbox reading-font-${font}`}>
                <input
                  type="radio"
                  name="reading-font"
                  checked={choices.font === font}
                  onChange={() => {
                    choose({ ...choices, font });
                  }}
                />{' '}
                {t(`skills.toolsFont_${font}`)}
              </label>
            ))}
          </fieldset>
          {switches.map(([key, label]) => (
            <label key={key} className="checkbox">
              <input
                type="checkbox"
                checked={choices[key]}
                onChange={(event) => {
                  choose({ ...choices, [key]: event.target.checked });
                }}
              />{' '}
              {t(`skills.${label}`)}
            </label>
          ))}
          <p>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                store.clear();
                setChoices(start);
              }}
            >
              {t('skills.toolsReset')}
            </button>
          </p>
        </div>
      </details>
      {choices.readingRuler ? <ReadingRuler /> : null}
      <ReadingRate.Provider value={speechRate(choices)}>{props.children}</ReadingRate.Provider>
    </div>
  );
}
