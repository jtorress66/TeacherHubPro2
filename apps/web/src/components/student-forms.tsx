'use client';

import { useActionState, useState } from 'react';
import {
  spokenQuestion,
  spokenQuestionParts,
  type StudentQuestion,
  withoutBold,
} from '@thp/domain';
import { BoldText } from './bold-text.tsx';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  submitAnswersAction,
  submitPassAnswersAction,
  type StudentFormState,
} from '../app/_lib/student-actions.ts';
import { FormAlert, Submit } from './forms.tsx';
import { Hidden } from './form-fields.tsx';
import { ReadAloud } from './read-aloud.tsx';
import { SpeakAnswer } from './speak-answer.tsx';
import { prefill, type Prefill } from '../server/form-values.ts';

const initial: StudentFormState = {};

/** The id of a typed answer's field, where spoken words go. */
const answerId = (question: StudentQuestion) => `answer-${question.id}`;

const typed = (question: StudentQuestion) =>
  question.type === 'essay' || question.type === 'short_answer' || question.type === 'fill_blank';

/** The tools from the student's supports that change how they answer. */
export interface AnswerTools {
  readonly oneAtATime: boolean;
  readonly spokenAnswers: boolean;
}

const noAnswerTools: AnswerTools = { oneAtATime: false, spokenAnswers: false };

/** How a student answers one question, by its type. */
function Answer({
  locale,
  question,
  sent,
}: {
  readonly locale: Locale;
  readonly question: StudentQuestion;
  readonly sent: Prefill;
}) {
  const t = createTranslator(locale);
  const name = `q.${question.id}`;
  if (question.type === 'multiple_choice' || question.type === 'true_false') {
    const choices =
      question.type === 'true_false'
        ? [
            ['true', t('questions.true')],
            ['false', t('questions.false')],
          ]
        : question.options.map((option, index) => [String(index), option]);
    return (
      <div className="choices" role="radiogroup" aria-label={withoutBold(question.prompt)}>
        {choices.map(([value, label], index) => (
          <label key={value} className="checkbox" data-read-part={`choice-${String(index)}`}>
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={sent.text(name) === value}
            />{' '}
            <BoldText text={label ?? ''} />
          </label>
        ))}
      </div>
    );
  }
  if (question.type === 'matching') {
    return (
      <div className="stack">
        {question.lefts.map((left, index) => (
          <div key={left} className="field">
            <label htmlFor={`${question.id}-${left}`} data-read-part={`choice-${String(index)}`}>
              {left}
            </label>
            <select
              id={`${question.id}-${left}`}
              name={`m.${question.id}.${left}`}
              defaultValue={sent.text(`m.${question.id}.${left}`, '')}
            >
              <option value="">{t('student.choose')}</option>
              {question.rights.map((right) => (
                <option key={right} value={right}>
                  {right}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    );
  }
  const long = question.type === 'essay' || question.type === 'short_answer';
  return long ? (
    <textarea
      id={answerId(question)}
      name={name}
      rows={question.type === 'essay' ? 8 : 3}
      aria-label={withoutBold(question.prompt)}
      defaultValue={sent.text(name)}
    />
  ) : (
    <input
      id={answerId(question)}
      name={name}
      aria-label={withoutBold(question.prompt)}
      autoComplete="off"
      defaultValue={sent.text(name)}
    />
  );
}

/** A student's answer form; once handed in, the page shows that it was. */
export function StudentAnswerForm(props: {
  readonly locale: Locale;
  /** The student's link token; null for a student whose pass (a cookie) lets them in. */
  readonly token: string | null;
  readonly assignmentId: string;
  readonly questions: readonly StudentQuestion[];
  readonly tools?: AnswerTools | undefined;
}) {
  const t = createTranslator(props.locale);
  const tools = props.tools ?? noAnswerTools;
  const [current, setCurrent] = useState(0);
  const total = props.questions.length;
  const [state, action] = useActionState(
    props.token === null ? submitPassAnswersAction : submitAnswersAction,
    initial,
  );
  if (state.submitted === true) {
    return (
      <p role="status" className="notice">
        {t('student.submitted', { date: new Date().toLocaleDateString(props.locale) })}
      </p>
    );
  }
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" aria-label={t('student.submit')} key={sent.key}>
      <Hidden
        values={{
          locale: props.locale,
          ...(props.token === null ? {} : { token: props.token }),
          assignmentId: props.assignmentId,
        }}
      />
      <FormAlert
        message={state.errors === undefined ? undefined : Object.values(state.errors).join(' ')}
      />
      {tools.oneAtATime ? (
        <div className="stack one-at-a-time-progress">
          <p data-testid="question-progress">
            <strong>{t('skills.oneQuestionOf', { number: current + 1, total })}</strong>
          </p>
          <progress max={total} value={current + 1} aria-hidden="true" />
        </div>
      ) : null}
      <ol className="question-list">
        {props.questions.map((question, index) => (
          <li
            key={question.id}
            id={`q-${question.id}`}
            className="card stack"
            hidden={tools.oneAtATime && index !== current}
          >
            {question.instructions === null ? null : (
              <p className="hint" data-read-part="instructions">
                <BoldText text={question.instructions} />
              </p>
            )}
            <p>
              <strong data-read-part="prompt">
                <BoldText text={question.prompt} />
              </strong>{' '}
              <span className="muted small">
                {t('student.questionPoints', { points: question.points })}
              </span>
            </p>
            <p>
              <ReadAloud
                locale={props.locale}
                language={props.locale}
                text={spokenQuestion(question, {
                  true: t('questions.true'),
                  false: t('questions.false'),
                })}
                parts={spokenQuestionParts(question, {
                  true: t('questions.true'),
                  false: t('questions.false'),
                })}
                scopeId={`q-${question.id}`}
                context={t('student.listenQuestion', { number: index + 1 })}
              />
            </p>
            <Answer locale={props.locale} question={question} sent={sent} />
            {tools.spokenAnswers && typed(question) ? (
              <SpeakAnswer
                locale={props.locale}
                fieldId={answerId(question)}
                context={t('student.listenQuestion', { number: index + 1 })}
              />
            ) : null}
          </li>
        ))}
      </ol>
      {tools.oneAtATime ? (
        <div className="one-at-a-time-nav">
          {current > 0 ? (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setCurrent(current - 1);
              }}
            >
              ← {t('skills.previousQuestion')}
            </button>
          ) : null}
          {current < total - 1 ? (
            <button
              type="button"
              className="button"
              onClick={() => {
                setCurrent(current + 1);
              }}
            >
              {t('skills.nextQuestion')} →
            </button>
          ) : null}
        </div>
      ) : null}
      {tools.oneAtATime && current < total - 1 ? null : <Submit label={t('student.submit')} />}
    </form>
  );
}
