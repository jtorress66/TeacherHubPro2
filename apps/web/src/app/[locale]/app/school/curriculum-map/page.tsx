import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { minStudentsShown, type SchoolMapRow } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { mapStages } from '../../../../../components/map-stats.tsx';
import { MapTiming } from '../../../../../components/map-timing.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { basisName, monthNames, scheduleHref } from '../../../../../server/curriculum-map-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly searchParams: Promise<{ map?: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One standard: how many of the classes are at each stage, in words and as a bar. */
function Standard(props: {
  readonly locale: Locale;
  readonly row: SchoolMapRow;
  readonly classes: number;
  /** The month names, when the school has a schedule for this map. */
  readonly months: Readonly<Record<number, string>> | null;
}) {
  const t = createTranslator(props.locale);
  const { row, classes, months } = props;
  const timing = row.month === null ? 'not_scheduled' : row.behind > 0 ? 'behind' : 'on_time';
  return (
    <li className="map-row" data-testid="school-map-row">
      <div className="map-about">
        <p className="map-standard">
          <span className="standard-chip">{row.standard.code}</span>
          {row.standard.description === null ? null : <span> {row.standard.description}</span>}
        </p>
        {months === null ? null : (
          <MapTiming
            timing={timing}
            name={
              timing === 'behind'
                ? t('standards.mapBehindOf', { count: row.behind, total: classes })
                : t(`standards.mapTiming_${timing}`)
            }
            detail={
              row.month === null
                ? null
                : t('standards.mapMonth', { month: months[row.month] ?? '' })
            }
          />
        )}
      </div>
      <ul className="map-stages">
        {mapStages.map((stage) => (
          <li key={stage} className={`map-stage map-${stage}`}>
            <span className="map-stage-name">{t(`standards.mapStage_${stage}`)}</span>
            <span className="map-stage-detail">
              {t('standards.mapOf', { count: row[stage], total: classes })}
            </span>
            <span className="map-bar" aria-hidden="true">
              <span style={{ width: `${String((row[stage] / Math.max(classes, 1)) * 100)}%` }} />
            </span>
            {stage === 'learned' && row.tooFew > 0 ? (
              <span className="hint">{t('standards.mapTooFew', { count: row.tooFew })}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </li>
  );
}

/**
 * The school's curriculum map, for whoever manages it and its principal: how many classes have
 * planned, taught, tested and learned each standard. No students, teachers or ranking.
 */
export default async function SchoolMapPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const [found, book] = await Promise.all([
    app.getSchoolMaps.execute({ actor: user, timeZone: await teacherTimeZone() }),
    app.getStandardsBook.execute({ actor: user }),
  ]);
  if (!found.ok) notFound();
  const { withoutMap, maySchedule } = found.value;
  const maps = found.value.maps
    .map((map) => ({ ...map, name: basisName(locale, map.basis, book) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale, { numeric: true }));
  const asked = (await props.searchParams).map;
  const map = maps.find(({ key }) => key === asked) ?? maps[0];
  const isPrincipal = user.role === 'principal';
  return (
    <section className="stack curriculum-map">
      <p>
        <Link href={`/${locale}/app/school${isPrincipal ? '/learning' : ''}`}>
          {isPrincipal ? `← ${t('skills.schoolNav')}` : t('skills.schoolBack')}
        </Link>
      </p>
      <header className="page-hero card school-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('standards.mapEyebrow')}</p>
          <h1>{t('standards.mapTitle')}</h1>
          <p className="muted">{school.name}</p>
          <p>{t('standards.schoolMapIntro')}</p>
        </div>
        <ol className="map-steps">
          <li>{t('standards.schoolMapStep1')}</li>
          <li>{t(maySchedule ? 'standards.schoolMapStep2' : 'standards.schoolMapStep2View')}</li>
          <li>{t('standards.schoolMapStep3')}</li>
        </ol>
        {maySchedule ? (
          <p className="schedule-link">
            <Link
              className="button"
              href={
                map === undefined
                  ? `/${locale}/app/school/curriculum-map/schedule`
                  : scheduleHref(locale, map.basis)
              }
            >
              {t('standards.scheduleOpen')}
            </Link>{' '}
            <span className="muted">{t('standards.scheduleOpenHint')}</span>
          </p>
        ) : null}
        <p className="hint profile-privacy school-privacy">
          {t('standards.schoolMapPrivacy', { min: minStudentsShown })}
        </p>
      </header>
      {map === undefined ? (
        <p className="notice">{t('standards.schoolMapNone')}</p>
      ) : (
        <>
          <form className="card school-filters" method="get">
            <div className="field map-pick">
              <label htmlFor="school-map">{t('standards.schoolMapPick')}</label>
              <select id="school-map" name="map" defaultValue={map.key} key={map.key}>
                {maps.map(({ key, name, classes }) => (
                  <option key={key} value={key}>
                    {name} ({classes})
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="button">
              {t('skills.schoolApply')}
            </button>
            <p className="hint school-filters-hint">
              {t('standards.schoolMapClasses', { count: map.classes })}
            </p>
          </form>
          <ul className="map-rows" aria-label={map.name}>
            {map.rows.map((row) => (
              <Standard
                key={row.standard.code}
                locale={locale}
                row={row}
                classes={map.classes}
                months={map.scheduled ? monthNames(locale) : null}
              />
            ))}
          </ul>
          {map.scheduled ? <p className="hint">{t('standards.mapTimingRules')}</p> : null}
        </>
      )}
      {withoutMap === 0 || map === undefined ? null : (
        <p className="hint">{t('standards.schoolMapWithout', { count: withoutMap })}</p>
      )}
    </section>
  );
}
