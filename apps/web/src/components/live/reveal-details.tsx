'use client';

import type { ReactNode } from 'react';
import type { LiveView } from '@thp/application';
import type { LiveStyle } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { optionLabel } from './answer-options.tsx';

type Revealed = NonNullable<LiveView['reveal']>;
type Question = NonNullable<LiveView['question']>;

interface DetailProps {
  readonly locale: Locale;
  readonly question: Question;
  readonly reveal: Revealed;
}

function RightAnswer({ locale, question, reveal }: DetailProps) {
  const t = createTranslator(locale);
  const answer =
    reveal.correctChoice >= 0
      ? optionLabel(question, reveal.correctChoice, locale)
      : (reveal.rightAnswer ?? '');
  return (
    <p role="status" className="notice">
      {t('live.correctAnswer', { answer })}
    </p>
  );
}

function PercentRight({ locale, reveal }: Omit<DetailProps, 'question'>) {
  const percent = reveal.stats.percentCorrect;
  if (percent === null) return null;
  return <p className="chip">{createTranslator(locale)('live.percentRight', { percent })}</p>;
}

/** The class's slider numbers, smallest first, with no names. */
function SliderValues({ locale, reveal }: Omit<DetailProps, 'question'>) {
  const t = createTranslator(locale);
  return (
    <>
      <h3>{t('live.sliderAnswers')}</h3>
      <ul className="chip-list" aria-label={t('live.sliderAnswers')}>
        {reveal.stats.values.map((value, index) => (
          <li key={index} className="chip">
            {value}
          </li>
        ))}
      </ul>
    </>
  );
}

/** What the big screen adds at the reveal for each style. A new style is a new entry. */
const details: Readonly<Record<LiveStyle, (props: DetailProps) => ReactNode>> = {
  choices: RightAnswer,
  true_false: RightAnswer,
  poll: (props) => (
    <p role="status" className="notice">
      {createTranslator(props.locale)('live.votes')}
    </p>
  ),
  typed: (props) => (
    <>
      <RightAnswer {...props} />
      <PercentRight {...props} />
    </>
  ),
  slider: (props) => (
    <>
      <RightAnswer {...props} />
      <PercentRight {...props} />
      <SliderValues {...props} />
    </>
  ),
};

export function RevealDetails(props: DetailProps) {
  const Details = details[props.question.style];
  return <Details {...props} />;
}

/** Which tile to mark right: none for a poll, which has no right answer. */
export const markedChoice = (reveal: Revealed | null): number | null =>
  typeof reveal?.rightAnswer === 'string' ? reveal.correctChoice : null;
