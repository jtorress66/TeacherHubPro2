'use client';

import { useEffect, useRef, useState } from 'react';
import {
  type GamePicture,
  type ShownQuestion,
  type QuizView,
  type TimeAttackView,
  type TrueFalseView,
} from '@thp/domain';
import { BoldText } from '../bold-text.tsx';
import { createTranslator } from '@thp/i18n';
import { GamePictureImage } from '../game-picture.tsx';
import { SliderAnswerForm, TypedAnswerForm } from '../answer-inputs.tsx';
import type { RendererProps } from './renderer.ts';

/** How a question is answered: by tapping a choice, typing, or moving a slider. */
type AnswerControl =
  | { readonly kind: 'choices'; readonly choices: readonly { label: string; value: unknown }[] }
  | { readonly kind: 'typed' }
  | { readonly kind: 'slider'; readonly min: number; readonly max: number; readonly step: number };

const tapOptions = (options: readonly string[]): AnswerControl => ({
  kind: 'choices',
  choices: options.map((label, value) => ({ label, value })),
});

/** The control for each quiz question type. A new type is a new entry. */
const controls: {
  readonly [T in NonNullable<ShownQuestion['type']>]: (
    q: Extract<ShownQuestion, { type?: T }>,
  ) => AnswerControl;
} = {
  choice: (q) => tapOptions(q.options),
  poll: (q) => tapOptions(q.options),
  typed: () => ({ kind: 'typed' }),
  slider: (q) => ({ kind: 'slider', min: q.min, max: q.max, step: q.step }),
};

const controlOf = (q: ShownQuestion | undefined): AnswerControl =>
  q === undefined
    ? tapOptions([])
    : (controls[q.type ?? 'choice'] as (q: ShownQuestion) => AnswerControl)(q);

/** One question at a time; each answer moves on. */
function OneAtATime(props: {
  readonly total: number;
  readonly locale: RendererProps<QuizView>['locale'];
  readonly prompt: (index: number) => string;
  readonly picture: (index: number) => GamePicture | null | undefined;
  readonly control: (index: number) => AnswerControl;
  readonly onDone: (answers: unknown[]) => void;
  /** Called with the answers so far after each one. */
  readonly onAnswer?: (answers: unknown[]) => void;
}) {
  const t = createTranslator(props.locale);
  const [index, setIndex] = useState(0);
  const answers = useRef<unknown[]>([]);
  if (index >= props.total) return null;
  const answer = (value: unknown) => {
    answers.current = [...answers.current, value];
    props.onAnswer?.(answers.current);
    if (index + 1 === props.total) props.onDone(answers.current);
    else setIndex(index + 1);
  };
  const control = props.control(index);
  return (
    <div className="stack game-question">
      <p className="muted small">{t('gamePlay.progress', { n: index + 1, total: props.total })}</p>
      <h2>
        <BoldText text={props.prompt(index)} />
      </h2>
      <GamePictureImage picture={props.picture(index)} />
      {control.kind === 'typed' ? (
        <TypedAnswerForm key={index} locale={props.locale} onSend={answer} />
      ) : null}
      {control.kind === 'slider' ? (
        <SliderAnswerForm key={index} locale={props.locale} {...control} onSend={answer} />
      ) : null}
      {control.kind === 'choices' ? (
        <div className="button-row">
          {control.choices.map((choice) => (
            <button
              key={choice.label}
              type="button"
              className="button secondary"
              onClick={() => {
                answer(choice.value);
              }}
            >
              <BoldText text={choice.label} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function QuizRound({ view, locale, onDone }: RendererProps<QuizView>) {
  return (
    <OneAtATime
      locale={locale}
      total={view.questions.length}
      prompt={(i) => view.questions[i]?.prompt ?? ''}
      picture={(i) => view.questions[i]?.picture}
      control={(i) => controlOf(view.questions[i])}
      onDone={onDone}
    />
  );
}

/** A quiz against the clock: when time runs out, the answers so far are sent. */
export function TimeAttackRound({ view, locale, onDone }: RendererProps<TimeAttackView>) {
  const t = createTranslator(locale);
  const [left, setLeft] = useState(view.seconds);
  const answers = useRef<unknown[]>([]);
  const finished = useRef(false);
  const finish = (given: unknown[]) => {
    if (finished.current) return;
    finished.current = true;
    onDone(given);
  };
  useEffect(() => {
    const timer = setInterval(() => {
      setLeft((seconds) => seconds - 1);
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (left <= 0) finish(answers.current);
  });
  return (
    <div className="stack">
      <p className="chip" role="timer">
        {t('gamePlay.timeLeft', { seconds: Math.max(0, left) })}
      </p>
      <OneAtATime
        locale={locale}
        total={view.questions.length}
        prompt={(i) => view.questions[i]?.prompt ?? ''}
        picture={(i) => view.questions[i]?.picture}
        control={(i) => controlOf(view.questions[i])}
        onDone={finish}
        onAnswer={(given) => {
          answers.current = given;
        }}
      />
    </div>
  );
}

export function TrueFalseRound({ view, locale, onDone }: RendererProps<TrueFalseView>) {
  const t = createTranslator(locale);
  return (
    <OneAtATime
      locale={locale}
      total={view.statements.length}
      prompt={(i) => view.statements[i] ?? ''}
      picture={(i) => view.pictures[i]}
      control={() => ({
        kind: 'choices',
        choices: [
          { label: t('gamePlay.true'), value: true },
          { label: t('gamePlay.false'), value: false },
        ],
      })}
      onDone={onDone}
    />
  );
}
