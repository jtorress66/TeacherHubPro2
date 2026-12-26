'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { withoutBold } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { ReadingRate } from './reading-tools.tsx';

/** One piece read aloud, and the `data-read-part` of the element on the page that shows it. */
export interface ReadPart {
  readonly key: string;
  readonly text: string;
}

const readingNow = 'reading-now';

/**
 * Reads text aloud (a lesson, an assignment's instructions or one question) with the device's own
 * voice: free, and the text never leaves the device. Hidden where the browser has no speech. Given
 * parts and the id of the element that holds them, it reads one part at a time and lights up the
 * part being read.
 */
export function ReadAloud(props: {
  readonly locale: Locale;
  readonly language: string;
  readonly text: string;
  /** What is read, for screen readers when a page has several buttons, e.g. "question 2". */
  readonly context?: string;
  readonly parts?: readonly ReadPart[];
  /** The element whose `[data-read-part]` children light up while read. */
  readonly scopeId?: string;
}) {
  const t = createTranslator(props.locale);
  const rate = useContext(ReadingRate);
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const lit = useRef<Element | null>(null);

  const light = (key: string | null) => {
    lit.current?.classList.remove(readingNow);
    lit.current =
      key === null || props.scopeId === undefined
        ? null
        : (document.getElementById(props.scopeId)?.querySelector(`[data-read-part="${key}"]`) ??
          null);
    lit.current?.classList.add(readingNow);
  };

  useEffect(() => {
    setSupported('speechSynthesis' in window);
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      lit.current?.classList.remove(readingNow);
    };
  }, []);

  if (!supported) return null;
  return (
    <button
      type="button"
      className="button secondary"
      aria-pressed={speaking}
      onClick={() => {
        const speech = window.speechSynthesis;
        if (speaking) {
          speech.cancel();
          light(null);
          setSpeaking(false);
          return;
        }
        const parts = props.parts ?? [{ key: '', text: props.text }];
        parts.forEach((part, index) => {
          const utterance = new SpeechSynthesisUtterance(withoutBold(part.text));
          utterance.lang = props.language;
          utterance.rate = rate;
          utterance.onstart = () => {
            light(part.key === '' ? null : part.key);
          };
          if (index === parts.length - 1) {
            utterance.onend = () => {
              light(null);
              setSpeaking(false);
            };
          }
          speech.speak(utterance);
        });
        setSpeaking(true);
      }}
    >
      {speaking ? t('learning.stop') : t('learning.listen')}
      {props.context === undefined ? null : (
        <span className="visually-hidden"> {props.context}</span>
      )}
    </button>
  );
}
