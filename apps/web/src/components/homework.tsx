import Link from 'next/link';
import type { HomeworkSummary, StudentHomework } from '@thp/application';
import type { HomeworkState } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  assignHomeworkAction,
  closeHomeworkAction,
  deleteHomeworkAction,
  reopenHomeworkAction,
} from '../app/_lib/homework-actions.ts';
import {
  aroundSlot,
  familyHomeworkLabel,
  slot,
  studentHomeworkLabel,
  type HomeworkProblem,
} from '../server/homework-view.ts';
import { Field } from './forms.tsx';
import { LocalTime } from './local-time.tsx';

interface TimeProps {
  readonly locale: Locale;
  /** The zone the server knows for the reader; the browser's own zone replaces it. */
  readonly timeZone: string;
}

/** A translated sentence with a date and time in it, shown in the reader's time zone. */
function WithTime(props: TimeProps & { readonly text: string; readonly at: Date }) {
  const [before, after] = aroundSlot(props.text);
  return (
    <>
      {before}
      {after === null ? null : (
        <>
          <LocalTime iso={props.at.toISOString()} locale={props.locale} timeZone={props.timeZone} />
          {after}
        </>
      )}
    </>
  );
}

const hidden = (fields: Readonly<Record<string, string>>) =>
  Object.entries(fields).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));

/** Closing (or reopening, once closed) the homework, and deleting it. */
export function HomeworkButtons(props: {
  readonly locale: Locale;
  readonly gameId: string;
  readonly homeworkId: string;
  readonly state: HomeworkState;
  readonly back: 'game' | 'progress';
}) {
  const t = createTranslator(props.locale);
  const fields = hidden({
    locale: props.locale,
    gameId: props.gameId,
    homeworkId: props.homeworkId,
    back: props.back,
  });
  const toggle = {
    open: { action: closeHomeworkAction, label: t('homework.close') },
    late: { action: closeHomeworkAction, label: t('homework.close') },
    closed: { action: reopenHomeworkAction, label: t('homework.reopen') },
  }[props.state];
  return (
    <div className="button-row">
      <form action={toggle.action}>
        {fields}
        <button type="submit" className="button secondary">
          {toggle.label}
        </button>
      </form>
      <form action={deleteHomeworkAction}>
        {fields}
        <button type="submit" className="button secondary">
          {t('homework.delete')}
        </button>
      </form>
    </div>
  );
}

/** The game page's homework section: the form to set it, then each homework with its counts. */
export function HomeworkSection(
  props: TimeProps & {
    readonly gameId: string;
    readonly hasClass: boolean;
    readonly homework: readonly HomeworkSummary[];
    readonly assigned: boolean;
    readonly problem: HomeworkProblem | null;
  },
) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack" aria-labelledby="homework-heading">
      <h2 id="homework-heading">{t('homework.title')}</h2>
      <p className="hint">{t('homework.intro')}</p>
      {props.assigned ? (
        <p role="status" className="notice">
          {t('homework.assigned')}
        </p>
      ) : null}
      {props.problem === null ? null : (
        <p role="alert" className="field-error">
          {t(`homework.problem_${props.problem}`)}
        </p>
      )}
      {props.hasClass ? (
        <form action={assignHomeworkAction} className="stack">
          {hidden({ locale: props.locale, gameId: props.gameId })}
          <div className="field-row">
            <Field
              id="homework-due-date"
              name="dueDate"
              type="date"
              label={t('homework.dueDate')}
              required
            />
            <Field
              id="homework-due-time"
              name="dueTime"
              type="time"
              label={t('homework.dueTime')}
              hint={t('homework.dueTimeHint')}
            />
          </div>
          <p>
            <button type="submit" className="button">
              {t('homework.assign')}
            </button>
          </p>
        </form>
      ) : (
        <p>{t('homework.needsClass')}</p>
      )}
      {props.homework.length === 0 ? (
        <p className="muted">{t('homework.none')}</p>
      ) : (
        <ul className="list" aria-label={t('homework.list')}>
          {props.homework.map(({ homework, state, done, late, notStarted }) => (
            <li key={homework.id} className="stack">
              <p>
                <strong>
                  <WithTime
                    {...props}
                    text={t('homework.dueOn', { date: slot })}
                    at={homework.dueAt}
                  />
                </strong>{' '}
                <span className="chip">{t(`homework.state_${state}`)}</span>
              </p>
              <p className="muted">{t('homework.counts', { done, late, notStarted })}</p>
              <p>
                <Link href={`/${props.locale}/app/games/${props.gameId}/homework/${homework.id}`}>
                  {t('homework.seeProgress')}
                </Link>
              </p>
              <HomeworkButtons
                locale={props.locale}
                gameId={props.gameId}
                homeworkId={homework.id}
                state={state}
                back="game"
              />
            </li>
          ))}
        </ul>
      )}
      <p className="hint">{t('homework.closeHint')}</p>
    </section>
  );
}

/** The Homework list on a student's link page: each game with its due date or how it went. */
export function StudentHomeworkList(
  props: TimeProps & { readonly token: string; readonly homework: readonly StudentHomework[] },
) {
  const t = createTranslator(props.locale);
  if (props.homework.length === 0) return null;
  return (
    <>
      <h2>{t('homework.yourHomework')}</h2>
      <ul className="list" aria-label={t('homework.yourHomework')}>
        {props.homework.map((row) => (
          <li key={row.id}>
            <Link href={`/${props.locale}/s/${props.token}/games/${row.gameId}`}>{row.title}</Link>{' '}
            <span className="chip">
              <WithTime
                {...props}
                text={t(`homework.label_${studentHomeworkLabel(row)}`, { date: slot })}
                at={row.dueAt}
              />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The family portal's homework list: due date and whether it is done, never a score. */
export function FamilyHomeworkList(
  props: TimeProps & { readonly homework: readonly StudentHomework[] },
) {
  const t = createTranslator(props.locale);
  if (props.homework.length === 0) return null;
  return (
    <section className="stack" aria-labelledby="family-homework-heading">
      <h2 id="family-homework-heading">{t('homework.familyTitle')}</h2>
      <p className="hint">{t('homework.familyHint')}</p>
      <ul className="list" aria-label={t('homework.familyTitle')}>
        {props.homework.map((row) => (
          <li key={row.id}>
            {row.title} ·{' '}
            <WithTime {...props} text={t('homework.dueOn', { date: slot })} at={row.dueAt} />{' '}
            <span className="chip">{t(`homework.family_${familyHomeworkLabel(row)}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
