'use client';

import { useId, useState } from 'react';
import { maxTypedAnswerLength } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** A box to type a short answer and send it; empty answers are not sent. */
export function TypedAnswerForm(props: {
  readonly locale: Locale;
  readonly onSend: (text: string) => void;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [text, setText] = useState('');
  return (
    <form
      className="answer-input"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() === '') return;
        props.onSend(text.trim());
        setText('');
      }}
    >
      <label htmlFor={id}>{t('play.typeAnswer')}</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={maxTypedAnswerLength}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <button type="submit" className="button accent large" disabled={text.trim() === ''}>
        {t('play.send')}
      </button>
    </form>
  );
}

/** A slider from min to max that starts in the middle; the number chosen is shown as it moves. */
export function SliderAnswerForm(props: {
  readonly locale: Locale;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onSend: (value: number) => void;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const middle = props.min + Math.round((props.max - props.min) / 2 / props.step) * props.step;
  const [value, setValue] = useState(middle);
  return (
    <form
      className="answer-input"
      onSubmit={(event) => {
        event.preventDefault();
        props.onSend(value);
      }}
    >
      <label htmlFor={id}>{t('play.sliderValue', { value })}</label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={value}
        onChange={(event) => {
          setValue(Number(event.target.value));
        }}
      />
      <p className="slider-ends muted small" aria-hidden="true">
        <span>{props.min}</span>
        <span>{props.max}</span>
      </p>
      <button type="submit" className="button accent large">
        {t('play.send')}
      </button>
    </form>
  );
}
