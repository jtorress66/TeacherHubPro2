import Link from 'next/link';
import type { ObservationLog } from '@thp/application';
import type { ObservationPattern } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { formatDate } from '../../server/lesson-plan-display.ts';

/** Days seen in each of the last 12 weeks; every chart on the page has the same height scale. */
function WeekBars(props: {
  readonly locale: Locale;
  readonly pattern: ObservationPattern;
  readonly tallest: number;
}) {
  const t = createTranslator(props.locale);
  const { weeks, area } = props.pattern;
  return (
    <figure className="week-chart">
      <div
        className="week-bars"
        role="img"
        aria-label={t('observe.chartLabel', {
          area: t(`skills.supportArea_${area}`),
          values: weeks.map((week) => String(week.days)).join(', '),
        })}
      >
        {weeks.map((week) => (
          <span
            key={week.from}
            className="week-bar"
            title={`${formatDate(week.from, props.locale)}: ${String(week.days)}`}
          >
            {week.days === 0 ? null : <span className="week-count">{week.days}</span>}
            <span
              className={week.days === 0 ? 'week-fill week-none' : 'week-fill'}
              style={{ height: `${String((week.days / props.tallest) * 100)}%` }}
            />
          </span>
        ))}
      </div>
      <figcaption className="hint small">{t('observe.chart')}</figcaption>
    </figure>
  );
}

function Suggestion(props: {
  readonly locale: Locale;
  readonly pattern: ObservationPattern;
  readonly profileHref: string;
  readonly printHref: string;
}) {
  const t = createTranslator(props.locale);
  const { pattern } = props;
  const count = pattern.days;
  if (pattern.suggestion === null) return null;
  if (pattern.suggestion === 'talk_to_specialist') {
    return (
      <div className="pattern-note pattern-specialist">
        <p>
          <strong>{t('observe.specialistTitle')}</strong>
        </p>
        <p>
          {t('observe.specialistText', {
            count,
            date: formatDate(pattern.firstSeen, props.locale),
          })}
        </p>
        <p>
          <Link className="button secondary" href={props.printHref}>
            {t('observe.print')}
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="pattern-note">
      <p>
        <strong>{t('observe.tryTitle', { count })}</strong>
      </p>
      {pattern.toTry.length === 0 ? (
        <p>{t('observe.tryAll')}</p>
      ) : (
        <>
          <ul className="chip-list">
            {pattern.toTry.map((support) => (
              <li key={support} className="chip">
                {t(`skills.support_${support}`)}
              </li>
            ))}
          </ul>
          <p>
            <Link href={`${props.profileHref}#supports`}>{t('observe.tryLink')}</Link>
          </p>
        </>
      )}
    </div>
  );
}

/** What keeps coming up, area by area, with any suggestion and the reason for it. */
export function ObservationPatterns(props: {
  readonly locale: Locale;
  readonly patterns: ObservationLog['patterns'];
  readonly profileHref: string;
  readonly printHref: string;
}) {
  const t = createTranslator(props.locale);
  const { patterns } = props;
  const tallest = Math.max(
    3,
    ...(patterns ?? []).flatMap((pattern) => pattern.weeks.map((week) => week.days)),
  );
  return (
    <section className="card stack profile-card" aria-labelledby="patterns-heading">
      <h2 id="patterns-heading">{t('observe.patterns')}</h2>
      {patterns === null ? <p className="hint">{t('observe.patternsOff')}</p> : null}
      {patterns?.length === 0 ? <p className="muted">{t('observe.patternsEmpty')}</p> : null}
      {patterns === null || patterns.length === 0 ? null : (
        <ul className="pattern-list" aria-label={t('observe.patterns')}>
          {patterns.map((pattern) => (
            <li key={pattern.area} className="pattern" data-testid={`pattern-${pattern.area}`}>
              <div className="pattern-head">
                <h3>
                  <span className={`area-dot area-${pattern.area}`} aria-hidden="true" />{' '}
                  {t(`skills.supportArea_${pattern.area}`)}
                </h3>
                <span className="hint">{t('observe.days', { count: pattern.days })}</span>
              </div>
              <WeekBars locale={props.locale} pattern={pattern} tallest={tallest} />
              <Suggestion
                locale={props.locale}
                pattern={pattern}
                profileHref={props.profileHref}
                printHref={props.printHref}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** What was tried: how often it helped, and how often it did not. */
export function TriedResults(props: {
  readonly locale: Locale;
  readonly tried: ObservationLog['tried'];
}) {
  const t = createTranslator(props.locale);
  const lists = [
    ['helped', 'observe.helpedTitle', props.tried.helped],
    ['didNot', 'observe.didNotTitle', props.tried.didNot],
  ] as const;
  return (
    <div className="profile-columns">
      {lists.map(([key, label, counts]) => (
        <section key={key} className="card stack profile-card" aria-labelledby={`tried-${key}`}>
          <h2 id={`tried-${key}`}>{t(label)}</h2>
          {counts.length === 0 ? (
            <p className="muted">{t('observe.triedEmpty')}</p>
          ) : (
            <ul className="tried-list" aria-label={t(label)}>
              {counts.map(({ support, times }) => (
                <li key={support}>
                  <span>{t(`skills.support_${support}`)}</span>{' '}
                  <strong>{t('observe.times', { count: times })}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
