import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { schoolYearMonths } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { MapBasisForm } from '../../../../../../components/map-basis-form.tsx';
import { ScheduleForm } from '../../../../../../components/schedule-form.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import {
  basisName,
  monthNames,
  scheduleChoice,
  scheduleFrom,
  scheduleHref,
} from '../../../../../../server/curriculum-map-view.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { openScheduleAction } from '../../../../../_lib/curriculum-map-actions.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const steps = [
  'standards.scheduleStep1',
  'standards.scheduleStep2',
  'standards.scheduleStep3',
] as const;

/** The usual school year, for the order of the months until the school says when its year starts. */
const usualStart = 8;

/**
 * The school's schedule, for whoever runs the school: the month each standard is planned for.
 * Without a choice it lists what the classes follow; with one, every standard of that grade.
 */
export default async function SchedulePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const search = await props.searchParams;
  const choice = scheduleChoice(search);
  const [list, book] = await Promise.all([
    app.listStandardsSchedules.execute({ actor: user }),
    app.getStandardsBook.execute({ actor: user }),
  ]);
  if (!list.ok) notFound();
  const here = `/${locale}/app/school/curriculum-map`;

  if (choice === null) {
    const own = list.value
      .map((one) => ({ ...one, name: basisName(locale, one.basis, book) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale, { numeric: true }));
    return (
      <section className="stack curriculum-map">
        <p>
          <Link href={here}>{t('standards.scheduleBackMap')}</Link>
        </p>
        <header className="page-hero card school-hero">
          <div className="page-hero-text">
            <p className="profile-eyebrow">{t('standards.scheduleEyebrow')}</p>
            <h1>{t('standards.scheduleTitle')}</h1>
            <p className="muted">{school.name}</p>
            <p>{t('standards.scheduleIntro')}</p>
          </div>
          <ol className="schedule-steps">
            {steps.map((step) => (
              <li key={step}>{t(step)}</li>
            ))}
          </ol>
        </header>
        {own.length === 0 ? null : (
          <section className="stack" aria-labelledby="schedule-yours">
            <h2 id="schedule-yours">{t('standards.scheduleYours')}</h2>
            <ul className="map-rows">
              {own.map(({ basis, name, classes, standards, scheduled }) => (
                <li key={name} className="map-row schedule-row" data-testid="schedule-choice">
                  <div className="schedule-name">
                    <p className="map-follows">{name}</p>
                    <p className="hint">
                      {t('standards.scheduleCount', { count: scheduled, total: standards })} ·{' '}
                      {t('standards.schoolMapClasses', { count: classes })}
                    </p>
                  </div>
                  <Link
                    className="button"
                    href={scheduleHref(locale, basis)}
                    aria-label={t('standards.scheduleEditFor', { name })}
                  >
                    {t('standards.scheduleEdit')}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card stack" aria-labelledby="schedule-another">
          <h2 id="schedule-another">
            {t(own.length === 0 ? 'standards.scheduleStep1' : 'standards.scheduleAnother')}
          </h2>
          <p className="hint">{t('standards.scheduleAnotherHint')}</p>
          <MapBasisForm
            locale={locale}
            label={t('standards.scheduleAnother')}
            action={openScheduleAction}
            hints={{
              list: t('standards.scheduleListHint'),
              course: t('standards.scheduleCourseHint'),
            }}
            lists={{
              main:
                book.lists[school.standardsList] === undefined
                  ? 'common_core'
                  : school.standardsList,
              ownName: book.lists.own?.name ?? null,
            }}
            start={{ subject: '', grade: '' }}
            submit={t('standards.scheduleContinue')}
          />
        </section>
      </section>
    );
  }

  const found = await app.getStandardsSchedule.execute({ actor: user, choice });
  if (!found.ok) notFound();
  const { basis, standards, firstMonth, months } = found.value;
  // Opened from a class's map, the page leads back to that map, not to the school's.
  const from = scheduleFrom(search);
  const back = from === null ? here : `/${locale}/app/classes/${from}/curriculum-map`;
  const names = monthNames(locale);
  const scheduled = standards.filter(({ code }) => months[code] !== undefined).length;
  return (
    <section className="stack curriculum-map">
      <p>
        {from === null ? (
          <Link href={`${here}/schedule`}>{t('standards.scheduleAll')}</Link>
        ) : (
          <Link href={back}>{t('standards.scheduleBackMap')}</Link>
        )}
      </p>
      <header className="page-hero card school-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('standards.scheduleEyebrow')}</p>
          <h1>{t('standards.scheduleTitle')}</h1>
          <p className="map-follows">{basisName(locale, basis, book)}</p>
          <p>{t('standards.scheduleStep2')}</p>
          <p className="hint">
            {t('standards.scheduleCount', { count: scheduled, total: standards.length })}
          </p>
        </div>
      </header>
      {search.saved === '1' ? (
        <p className="notice" role="status">
          {scheduled === 0
            ? t('standards.scheduleRemoved')
            : t('standards.scheduleSaved', { count: scheduled, total: standards.length })}{' '}
          <Link href={back}>{t('standards.scheduleBackMap')}</Link>
        </p>
      ) : null}
      <ScheduleForm
        locale={locale}
        choice={{
          standardsList: basis.standardsList,
          subject: basis.subject,
          grade: basis.grade,
          standardsCourse: basis.course ?? '',
          from: from ?? '',
        }}
        standards={standards}
        months={schoolYearMonths(firstMonth ?? usualStart).map((month) => ({
          id: String(month),
          name: names[month] ?? '',
        }))}
        firstMonth={firstMonth}
        chosen={months}
      />
    </section>
  );
}
