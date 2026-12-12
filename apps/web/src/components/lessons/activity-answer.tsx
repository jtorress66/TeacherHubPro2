'use client';

import { useState } from 'react';
import {
  lettered,
  maxOpenAnswerLength,
  maxWordLength,
  selfCheckRatings,
  type ResponseAnswer,
  type SlideActivity,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { DrawingPad } from './drawing-pad.tsx';
import type { Strokes } from './lesson-helpers.ts';

/** What a student sends for the slide on screen; the server checks it against the activity. */
export interface AnswerMessage {
  readonly choice?: number;
  readonly text?: string;
  readonly strokes?: Strokes;
  readonly rating?: number;
}

function Choices(props: {
  readonly labels: readonly string[];
  readonly chosen: number | null;
  readonly disabled: boolean;
  readonly onChoose: (index: number) => void;
}) {
  return (
    <div className="answer-grid">
      {props.labels.map((label, index) => (
        <button
          key={index}
          type="button"
          className={`answer answer-${String(index % 6)}${
            props.chosen !== null && props.chosen !== index ? ' faded' : ''
          }`}
          aria-pressed={props.chosen === index}
          disabled={props.disabled}
          onClick={() => {
            props.onChoose(index);
          }}
        >
          <span className="answer-text">{label}</span>
        </button>
      ))}
    </div>
  );
}

function Written(props: {
  readonly locale: Locale;
  readonly long: boolean;
  readonly earlier: string;
  readonly disabled: boolean;
  readonly onSend: (text: string) => void;
}) {
  const t = createTranslator(props.locale);
  const [text, setText] = useState(props.earlier);
  const label = props.long ? t('lessons.yourAnswer') : t('lessons.yourWord');
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() !== '') props.onSend(text.trim());
      }}
    >
      <div className="field">
        <label htmlFor="lesson-answer">{label}</label>
        {props.long ? (
          <textarea
            id="lesson-answer"
            rows={4}
            maxLength={maxOpenAnswerLength}
            value={text}
            disabled={props.disabled}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        ) : (
          <input
            id="lesson-answer"
            maxLength={maxWordLength}
            autoComplete="off"
            value={text}
            disabled={props.disabled}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        )}
      </div>
      <button
        type="submit"
        className="button accent large"
        disabled={props.disabled || text.trim() === ''}
      >
        {t('lessons.send')}
      </button>
    </form>
  );
}

/** A student's way to answer the activity on screen; answering again replaces the answer. */
export function ActivityAnswer(props: {
  readonly locale: Locale;
  readonly activity: SlideActivity;
  readonly yourAnswer: ResponseAnswer | null;
  readonly locked: boolean;
  readonly onAnswer: (answer: AnswerMessage) => void;
}) {
  const t = createTranslator(props.locale);
  const { activity, yourAnswer, locked } = props;
  const earlierText = yourAnswer?.kind === 'text' ? yourAnswer.text : '';
  switch (activity.kind) {
    case 'poll':
    case 'quick_check':
      return (
        <Choices
          labels={lettered(activity.options)}
          chosen={yourAnswer?.kind === 'choice' ? yourAnswer.choice : null}
          disabled={locked}
          onChoose={(choice) => {
            props.onAnswer({ choice });
          }}
        />
      );
    case 'self_check':
      return (
        <Choices
          labels={selfCheckRatings.map((r) =>
            t(`lessons.rating_${String(r)}` as Parameters<typeof t>[0]),
          )}
          chosen={yourAnswer?.kind === 'rating' ? yourAnswer.rating - 1 : null}
          disabled={locked}
          onChoose={(index) => {
            props.onAnswer({ rating: index + 1 });
          }}
        />
      );
    case 'word_cloud':
    case 'open_answer':
      return (
        <Written
          locale={props.locale}
          long={activity.kind === 'open_answer'}
          earlier={earlierText}
          disabled={locked}
          onSend={(text) => {
            props.onAnswer({ text });
          }}
        />
      );
    case 'draw':
      return (
        <DrawingPad
          locale={props.locale}
          disabled={locked}
          onSend={(strokes) => {
            props.onAnswer({ strokes });
          }}
        />
      );
  }
}
