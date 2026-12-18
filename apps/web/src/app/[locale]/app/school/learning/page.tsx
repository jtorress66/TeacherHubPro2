import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { minStudentsShown, supportOutcomes, type LocalDate } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { SkillBar, SkillBarLegend } from '../../../../../components/skill-bar.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { formatPercent } from '../../../../../server/gradebook-display.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const one = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : '';

/**
 * TeacherHubPro 2.0: the school learning dashboard, for the school's admins and owner. Counts
 * from teacher-confirmed results only, never a student's name; small classes stay hidden.
 */
export default async function SchoolLearningPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const timeZone = await teacherTimeZone();
  const found = await getAppContainer().getSchoolLearning.execute({
    actor: user,
    timeZone,
    since: one(query.since) || null,
    filter: { grade: one(query.grade), subject: one(query.subject), classId: one(query.class) },
  });
  if (!found.ok) notFound();
  const view = found.value;
  const { totals, impact } = view;
  const dayOf = (date: LocalDate) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${date}T12:00:00Z`),
    );
  const since = dayOf(view.since);
  const percent = (value: number | null) =>
    value === null ? t('skills.schoolNoData') : formatPercent(value, locale);
  const className = new Map<string, string>(view.classes.map((c) => [c.cls.id, c.cls.name]));
  const hours = Math.floor(view.timeSaved.minutes / 60);
  const minutes = view.timeSaved.minutes % 60;
  const timeText =
    hours > 0
      ? t('skills.timeSavedTotal', { hours, minutes })
      : t('skills.timeSavedShort', { minutes });
  const change = (row: (typeof view.skills)[number]) => {
    if (row.change === null)
      return { text: t('skills.schoolChangeNone', { date: since }), tone: '' };
    if (row.change > 0)
      return {
        text: t('skills.schoolChangeUp', { points: row.change, date: since }),
        tone: 'is-up',
      };
    if (row.change < 0)
      return {
        text: t('skills.schoolChangeDown', { points: -row.change, date: since }),
        tone: 'is-down',
      };
    return { text: t('skills.schoolChangeSame', { date: since }), tone: '' };
  };
  const stats = [
    {
      key: 'students',
      label: t('skills.schoolStatStudents'),
      value: String(totals.students),
      note: null,
      tone: '',
    },
    {
      key: 'demonstrated',
      label: t('skills.schoolStatDemonstrated'),
      value: percent(totals.demonstrated),
      note: t('skills.schoolStatDemonstratedNote', { count: totals.results }),
      tone: 'skill-demonstrated',
    },
    {
      key: 'plans',
      label: t('skills.schoolStatPlans', { date: since }),
      value: String(impact.approved),
      note: t('skills.schoolStatPlansNote', {
        checked: impact.checked,
        worked: impact.outcomes.worked,
      }),
      tone: 'skill-practice',
    },
    {
      key: 'time',
      label: t('skills.schoolStatTime', { date: since }),
      value: view.timeSaved.minutes === 0 ? t('skills.schoolNoData') : timeText,
      note: t('skills.schoolStatTimeNote'),
      tone: '',
    },
  ];

  return (
    <section className="stack school-learning">
      <p>
        <Link href={`/${locale}/app/school`}>{t('skills.schoolBack')}</Link>
      </p>
      <header className="page-hero card school-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.schoolEyebrow')}</p>
          <h1>{t('skills.schoolTitle')}</h1>
          <p className="muted">{school.name}</p>
          <p>{t('skills.schoolIntro')}</p>
        </div>
        <dl className="profile-stats" aria-label={t('skills.schoolTitle')}>
          {stats.map((stat) => (
            <div
              key={stat.key}
              className={`profile-stat ${stat.tone}`}
              data-testid={`stat-${stat.key}`}
            >
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
              {stat.note === null ? null : <dd className="school-stat-note">{stat.note}</dd>}
            </div>
          ))}
        </dl>
        <p className="hint profile-privacy school-privacy">
          {t('skills.schoolPrivacy', { min: minStudentsShown })}
        </p>
      </header>

      <form className="card school-filters" method="get" aria-label={t('skills.schoolFilters')}>
        <div className="field">
          <label htmlFor="school-grade">{t('skills.schoolGrade')}</label>
          <select id="school-grade" name="grade" defaultValue={view.filter.grade}>
            <option value="">{t('skills.schoolAll')}</option>
            {view.options.grades.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="school-subject">{t('skills.schoolSubject')}</label>
          <select id="school-subject" name="subject" defaultValue={view.filter.subject}>
            <option value="">{t('skills.schoolAll')}</option>
            {view.options.subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="school-class">{t('skills.schoolClass')}</label>
          <select id="school-class" name="class" defaultValue={view.filter.classId}>
            <option value="">{t('skills.schoolAll')}</option>
            {view.options.classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="school-since">{t('skills.schoolSince')}</label>
          <input
            id="school-since"
            name="since"
            type="date"
            defaultValue={view.since}
            max={view.today}
            aria-describedby="school-since-hint"
          />
        </div>
        <button type="submit" className="button">
          {t('skills.schoolApply')}
        </button>
        <p id="school-since-hint" className="hint school-filters-hint">
          {t('skills.schoolSinceHint')}
        </p>
      </form>

      <section className="card stack school-card" aria-labelledby="school-skills-heading">
        <h2 id="school-skills-heading">{t('skills.schoolSkillsTitle')}</h2>
        <p className="hint">{t('skills.schoolSkillsHint')}</p>
        {view.skills.length === 0 ? (
          <p className="muted">{t('skills.schoolSkillsNone')}</p>
        ) : (
          <>
            <SkillBarLegend locale={locale} />
            <ul className="school-skills">
              {view.skills.map((row) => {
                const moved = change(row);
                return (
                  <li key={row.standard.code} className="school-skill" data-testid="school-skill">
                    <div className="school-skill-head">
                      <span className="intel-skill-name">
                        <span className="standard-chip">{row.standard.code}</span>
                        {row.standard.description === null ? null : (
                          <span className="muted"> · {row.standard.description}</span>
                        )}
                      </span>
                      <span className="school-skill-figures">
                        <strong>
                          {row.demonstrated === null
                            ? t('skills.schoolTooFew')
                            : t('skills.schoolDemonstrated', {
                                percent: percent(row.demonstrated),
                              })}
                        </strong>
                        <span className={`school-change ${moved.tone}`} data-testid="school-change">
                          {moved.text}
                        </span>
                      </span>
                    </div>
                    {row.demonstrated === null ? null : <SkillBar locale={locale} skill={row} />}
                    <details className="school-classes">
                      <summary>
                        {t('skills.schoolByClass')} ({row.classes.length})
                      </summary>
                      <ul>
                        {row.classes.map((cls) => (
                          <li
                            key={cls.classId}
                            className="school-class-row"
                            data-testid="school-class-row"
                          >
                            <span className="school-class-name">{className.get(cls.classId)}</span>
                            {cls.counts === null ? (
                              <span className="muted">{t('skills.schoolTooFew')}</span>
                            ) : (
                              <SkillBar locale={locale} skill={{ counts: cls.counts }} />
                            )}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section className="card stack school-card" aria-labelledby="school-needs-heading">
        <h2 id="school-needs-heading">{t('skills.schoolNeedsTitle')}</h2>
        <p className="hint">{t('skills.schoolNeedsHint')}</p>
        <TableScroll>
          <table className="roster school-needs" aria-label={t('skills.schoolNeedsTitle')}>
            <thead>
              <tr>
                <th scope="col">{t('skills.schoolColClass')}</th>
                <th scope="col">{t('skills.schoolColTeacher')}</th>
                <th scope="col">{t('skills.schoolColLevelled')}</th>
                <th scope="col">
                  <span className="skill-swatch skill-reteach" aria-hidden="true" />
                  {t('skills.schoolColTargeted')}
                </th>
                <th scope="col">
                  <span className="skill-swatch skill-practice" aria-hidden="true" />
                  {t('skills.schoolColReinforcement')}
                </th>
                <th scope="col">
                  <span className="skill-swatch skill-demonstrated" aria-hidden="true" />
                  {t('skills.schoolColOnTrack')}
                </th>
                <th scope="col">{t('skills.schoolColWaiting')}</th>
              </tr>
            </thead>
            <tbody>
              {view.classes.map(({ cls, teacher, needs, plansWaiting }) => (
                <tr key={cls.id} data-testid="school-needs-row">
                  <th scope="row">
                    {cls.name}
                    {cls.sample ? (
                      <span className="standard-chip school-sample">{t('sample.badge')}</span>
                    ) : null}
                  </th>
                  <td>{teacher}</td>
                  <td>{needs.levelled}</td>
                  {needs.groups === null ? (
                    <td colSpan={3} className="muted">
                      {t('skills.schoolTooFew')}
                    </td>
                  ) : (
                    <>
                      <td>{needs.groups.targeted}</td>
                      <td>{needs.groups.reinforcement}</td>
                      <td>{needs.groups.onTrack}</td>
                    </>
                  )}
                  <td>{plansWaiting}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </section>

      <div className="profile-columns">
        <section className="card stack school-card" aria-labelledby="school-impact-heading">
          <h2 id="school-impact-heading">{t('skills.schoolImpactTitle')}</h2>
          <p className="hint">{t('skills.schoolImpactHint', { date: since })}</p>
          {impact.approved === 0 ? (
            <p className="muted">{t('skills.schoolImpactNone', { date: since })}</p>
          ) : (
            <>
              <dl className="school-figures">
                <div>
                  <dt>{t('skills.schoolImpactApproved')}</dt>
                  <dd>{impact.approved}</dd>
                </div>
                <div>
                  <dt>{t('skills.schoolImpactChecked')}</dt>
                  <dd>{impact.checked}</dd>
                </div>
                <div>
                  <dt>{t('skills.schoolImpactCompared')}</dt>
                  <dd>{impact.compared}</dd>
                </div>
              </dl>
              {impact.movedUp === null || impact.averageChange === null ? (
                <p className="hint">{t('skills.schoolImpactTooFew', { min: minStudentsShown })}</p>
              ) : (
                <p className="school-impact-result">
                  {t('skills.schoolImpactMovedUp', {
                    count: impact.movedUp,
                    total: impact.compared,
                  })}{' '}
                  ·{' '}
                  {impact.averageChange < 0
                    ? t('skills.schoolImpactChangeDown', { points: -impact.averageChange })
                    : t('skills.schoolImpactChangeUp', { points: impact.averageChange })}
                </p>
              )}
              <h3>{t('skills.schoolImpactOutcomes')}</h3>
              <ul className="school-outcomes">
                {supportOutcomes.map((outcome) => (
                  <li key={outcome} className={`family-status school-outcome is-${outcome}`}>
                    {t(`skills.outcome_${outcome}`)}: {impact.outcomes[outcome]}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card stack school-card" aria-labelledby="school-time-heading">
          <h2 id="school-time-heading">{t('skills.schoolTimeTitle')}</h2>
          {view.timeSaved.minutes === 0 ? (
            <p className="muted">{t('skills.schoolTimeNone', { date: since })}</p>
          ) : (
            <>
              <p className="school-time-total">{timeText}</p>
              <ul className="school-time-items">
                {view.timeSaved.items.map((item) => (
                  <li key={item.action}>
                    {t(`skills.timeSaved_${item.action}`, {
                      units: item.units,
                      minutes: item.minutesEach,
                    })}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="hint">{t('skills.schoolTimeMethod', { date: since })}</p>
        </section>
      </div>

      <section className="card stack school-card" aria-labelledby="school-more-heading">
        <h2 id="school-more-heading">{t('skills.schoolMoreTitle')}</h2>
        <p className="hint">{t('skills.schoolMoreHint')}</p>
        <p>
          <Link className="button secondary" href={`/${locale}/app/school`}>
            {t('skills.schoolMoreLink')}
          </Link>
        </p>
      </section>
    </section>
  );
}
