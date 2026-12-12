import { lettered, type SlideActivity, type SlideResults } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { DrawingPicture } from './drawing-picture.tsx';
import { percentOf, wordScale } from './lesson-helpers.ts';

/** Hides (or shows again) one student's answer; only the teacher's screen passes it. */
export type HideAnswer = (participantId: string, hidden: boolean) => void;

function Bars(props: {
  readonly locale: Locale;
  readonly labels: readonly string[];
  readonly counts: readonly number[];
  readonly total: number;
  readonly right?: number | null;
}) {
  const t = createTranslator(props.locale);
  return (
    <ul className="result-bars">
      {props.labels.map((label, index) => {
        const count = props.counts[index] ?? 0;
        const percent = percentOf(count, props.total);
        const right = props.right === index;
        return (
          <li key={index} className={right ? 'right' : undefined}>
            <span className="result-label">
              {label}
              {right ? ` ✓ ${t('lessons.rightAnswer')}` : ''}
            </span>
            <span className="result-bar" aria-hidden="true">
              <span style={{ width: `${String(percent)}%` }} />
            </span>
            <span className="result-count">{t('lessons.countPercent', { count, percent })}</span>
          </li>
        );
      })}
    </ul>
  );
}

function HideButton(props: {
  readonly locale: Locale;
  readonly participantId: string;
  readonly onHide: HideAnswer | undefined;
}) {
  const t = createTranslator(props.locale);
  if (props.onHide === undefined) return null;
  const hide = props.onHide;
  return (
    <button
      type="button"
      className="link-button"
      onClick={() => {
        hide(props.participantId, true);
      }}
    >
      {t('lessons.hide')}
    </button>
  );
}

/** A slide's answers as the class sees them: bars, a word cloud, answers or drawings. */
export function LessonResults(props: {
  readonly locale: Locale;
  readonly activity: SlideActivity;
  readonly results: SlideResults;
  readonly onHide?: HideAnswer;
}) {
  const t = createTranslator(props.locale);
  const { results, activity } = props;
  const options = 'options' in activity ? lettered(activity.options) : [];
  const most = results.kind === 'words' ? Math.max(1, ...results.words.map((w) => w.count)) : 1;
  const ratings = [1, 2, 3, 4].map((r) =>
    t(`lessons.rating_${String(r)}` as Parameters<typeof t>[0]),
  );
  return (
    <section className="lesson-results stack" aria-label={t('lessons.results')}>
      <p className="muted">{t('lessons.answerCount', { count: results.total })}</p>
      {results.kind === 'choices' ? (
        <Bars
          locale={props.locale}
          labels={options}
          counts={results.counts}
          total={results.total}
          right={results.answer}
        />
      ) : null}
      {results.kind === 'ratings' ? (
        <Bars
          locale={props.locale}
          labels={ratings}
          counts={results.counts}
          total={results.total}
        />
      ) : null}
      {results.kind === 'words' ? (
        <ul className="word-cloud">
          {results.words.map(({ word, count }) => (
            <li
              key={word}
              style={{
                fontSize: `${String(wordScale(count, most))}rem`,
              }}
            >
              {word}
              {count > 1 ? <span className="visually-hidden"> ({count})</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {results.kind === 'texts' ? (
        <ul className="open-answers">
          {results.answers.map((answer) => (
            <li key={answer.participantId} className="card">
              <p>{answer.text}</p>
              <HideButton
                locale={props.locale}
                participantId={answer.participantId}
                onHide={props.onHide}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {results.kind === 'drawings' ? (
        <ul className="drawing-grid">
          {results.drawings.map((drawing, index) => (
            <li key={drawing.participantId} className="card">
              <DrawingPicture
                strokes={drawing.strokes}
                label={t('lessons.drawingNumber', { n: index + 1 })}
              />
              <HideButton
                locale={props.locale}
                participantId={drawing.participantId}
                onHide={props.onHide}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
