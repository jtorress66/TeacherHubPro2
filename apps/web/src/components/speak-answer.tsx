'use client';

import { useEffect, useRef, useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';

/** The browser's speech-to-text, where it has one (Chrome and Edge name it with a prefix). */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | null {
  const found = window as unknown as {
    SpeechRecognition?: RecognitionClass;
    webkitSpeechRecognition?: RecognitionClass;
  };
  return found.SpeechRecognition ?? found.webkitSpeechRecognition ?? null;
}

/**
 * Lets a student speak a typed answer: the browser turns their voice into text, added to the field
 * for them to check. Hidden where the browser cannot. Only shown when their teacher chose spoken
 * answers and the school allows them.
 */
export function SpeakAnswer(props: {
  readonly locale: Locale;
  /** The id of the field the words go into. */
  readonly fieldId: string;
  /** What the answer is for, for screen readers, e.g. "question 2". */
  readonly context: string;
}) {
  const t = createTranslator(props.locale);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => {
    setSupported(recognitionClass() !== null);
    return () => {
      recognition.current?.stop();
    };
  }, []);

  if (!supported) return null;
  return (
    <div className="speak-answer">
      <button
        type="button"
        className="button secondary"
        aria-pressed={listening}
        onClick={() => {
          if (listening) {
            recognition.current?.stop();
            return;
          }
          const Speech = recognitionClass();
          if (Speech === null) return;
          const next = new Speech();
          next.lang = props.locale;
          next.interimResults = false;
          next.continuous = false;
          next.onresult = (event) => {
            const words = Array.from(event.results)
              .map((result) => result[0]?.transcript ?? '')
              .join(' ')
              .trim();
            const field = document.getElementById(props.fieldId);
            if (
              words !== '' &&
              (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)
            ) {
              field.value = field.value.trim() === '' ? words : `${field.value.trimEnd()} ${words}`;
            }
          };
          next.onerror = () => {
            setFailed(true);
          };
          next.onend = () => {
            setListening(false);
          };
          recognition.current = next;
          setFailed(false);
          setListening(true);
          next.start();
        }}
      >
        <span aria-hidden="true">🎤 </span>
        {listening ? t('skills.speakStop') : t('skills.speakAnswer')}
        <span className="visually-hidden"> {props.context}</span>
      </button>
      <span className="hint small">{t('skills.speakNote')}</span>
      {failed ? (
        <p role="alert" className="field-error">
          {t('skills.speakFailed')}
        </p>
      ) : null}
    </div>
  );
}
