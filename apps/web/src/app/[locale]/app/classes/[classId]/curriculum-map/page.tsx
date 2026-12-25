import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  filterMap,
  mapFilters,
  onTrackPercent,
  type ClassId,
  type LocalDate,
  type MapFilter,
  type MapRow,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { ClassMapForm } from '../../../../../../components/class-map-form.tsx';
import { MapStats } from '../../../../../../components/map-stats.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { basisName, mapFilterOf } from '../../../../../../server/curriculum-map-view.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { gradeOf, subjectOf } from '../../../../../../server/reteach-prefill.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { markStandardTaughtAction } from '../../../../../_lib/curriculum-map-actions.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<{ show?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One stage of a standard: done or not, always said in words and not only by its color. */
function Stage(props: {
  readonly name: string;
  readonly done: boolean;
  readonly className: string;
  readonly children: React.ReactNode;
}) {
  return (
    <li className={`map-stage ${props.className} ${props.done ? 'is-done' : ''}`}>
      <span className="map-stage-name">
        <span className="map-mark" aria-hidden="true">
          {props.done ? '✓' : ''}
        </span>
        {props.name}
      </span>
      <span className="map-stage-detail">{props.children}</span>
    </li>
  );
}

function Standard(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly row: MapRow;
  readonly day: (date: LocalDate) => string;
}) {
  const { locale, row, day } = props;
  const t = createTranslator(locale);
  const { code, description } = row.standard;
  const taught = row.taughtOn !== null;
  const average = formatPercent(row.average, locale);
  return (
    <li className="map-row" data-testid="map-row">
      <p className="map-standard">
        <span className="standard-chip">{code}</span>
        {description === null ? null : <span> {description}</span>}
      </p>
      <ul className="map-stages">
        <Stage
          name={t('standards.mapStage_planned')}
          done={row.plannedWeeks.length > 0}
          className="map-planned"
        >
          {row.plannedWeeks.length === 0
            ? t('standards.mapNotPlanned')
            : row.plannedWeeks.map(day).join(', ')}
        </Stage>
        <Stage name={t('standards.mapStage_taught')} done={taught} className="map-taught">
          {row.taughtOn === null ? null : `${day(row.taughtOn)} `}
          <form action={markStandardTaughtAction}>
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="classId" value={props.classId} />
            <input type="hidden" name="code" value={code} />
            <input type="hidden" name="taught" value={taught ? 'no' : 'yes'} />
            <button
              type="submit"
              className={taught ? 'link-button' : 'button secondary map-teach'}
              aria-label={t(taught ? 'standards.mapUndoFor' : 'standards.mapMarkFor', { code })}
            >
              {t(taught ? 'standards.mapUndo' : 'standards.mapMark')}
            </button>
          </form>
        </Stage>
        <Stage name={t('standards.mapStage_tested')} done={row.tested} className="map-tested">
          {row.assignments === 0
            ? t('standards.mapNotTested')
            : row.tested
              ? t('standards.mapAssignments', { count: row.assignments })
              : t('standards.mapNoResults')}
        </Stage>
        <Stage name={t('standards.mapStage_learned')} done={row.learned} className="map-learned">
          {row.tested
            ? t(row.learned ? 'standards.mapLearnedYes' : 'standards.mapLearnedNo', { average })
            : '—'}
        </Stage>
      </ul>
    </li>
  );
}

/**
 * A class's curriculum map: every standard of its grade, planned, taught, tested and learned. The
 * teacher chooses once what it follows. Counts from plans and confirmed grades; no student names.
 */
export default async function CurriculumMapPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const [found, book] = await Promise.all([
    app.getClassMap.execute({ actor: user, classId: classId as ClassId }),
    app.getStandardsBook.execute({ actor: user }),
  ]);
  if (!found.ok) notFound();
  const { cls, chosen } = found.value;
  const said = subjectOf(cls.subject);
  const base = `/${locale}/app/classes/${cls.id}`;
  const form = (start: { subject: string; grade: string; course?: string }, main: string) => (
    <ClassMapForm
      locale={locale}
      classId={cls.id}
      lists={{
        main: book.lists[school.standardsList] === undefined ? 'common_core' : school.standardsList,
        ownName: book.lists.own?.name ?? null,
      }}
      start={start}
      submit={main}
    />
  );
  const back = (
    <p>
      <Link href={base}>← {t('gradebook.backToClass')}</Link>
    </p>
  );
  const heading = (
    <div className="page-hero-text">
      <p className="profile-eyebrow">{t('standards.mapEyebrow')}</p>
      <h1>
        {t('standards.mapTitle')}: {cls.name}
      </h1>
      {chosen === null ? null : (
        <p className="map-follows">{basisName(locale, chosen.basis, book)}</p>
      )}
      <p>{t('standards.mapIntro')}</p>
    </div>
  );

  if (chosen === null) {
    const start = {
      subject: said === 'english_language' ? 'ela' : (said ?? ''),
      grade: gradeOf(cls.grade) ?? '',
    };
    return (
      <section className="stack">
        {back}
        <header className="page-hero card school-hero">{heading}</header>
        <section className="card stack" aria-labelledby="map-choose">
          <h2 id="map-choose">{t('standards.mapChoose')}</h2>
          <p className="hint">
            {t('standards.mapChooseHint')}
            {start.subject === '' && start.grade === '' ? null : ` ${t('standards.mapFilled')}`}
          </p>
          {form(start, t('standards.mapOpenButton'))}
        </section>
      </section>
    );
  }

  const { basis, map } = chosen;
  const filter = mapFilterOf((await props.searchParams).show);
  const shown = filterMap(map.rows, filter);
  // Plan weeks and taught days are calendar dates, so they are read and shown in UTC.
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const day = (date: LocalDate) => format.format(new Date(`${date}T00:00:00Z`));
  const filters: readonly { readonly id: MapFilter | null; readonly label: string }[] = [
    { id: null, label: t('standards.coverageAll') },
    ...mapFilters.map((id) => ({ id, label: t(`standards.mapFilter_${id}`) })),
  ];
  return (
    <section className="stack curriculum-map">
      {back}
      <header className="page-hero card school-hero">
        {heading}
        <MapStats locale={locale} summary={map.summary} />
        <details className="map-change" open={map.rows.length === 0}>
          <summary>{t('standards.mapChange')}</summary>
          {form(
            {
              subject: basis.subject,
              grade: basis.grade,
              ...(basis.course === null ? {} : { course: basis.course }),
            },
            t('standards.mapSave'),
          )}
        </details>
      </header>
      {map.rows.length === 0 ? (
        <p className="notice">{t('standards.mapListGone')}</p>
      ) : (
        <>
          <nav aria-label={t('standards.coverageFilter')}>
            <p className="actions">
              {filters.map(({ id, label }) => (
                <Link
                  key={id ?? 'all'}
                  href={`${base}/curriculum-map${id === null ? '' : `?show=${id}`}`}
                  className={id === filter ? 'button' : 'button secondary'}
                  aria-current={id === filter ? 'page' : undefined}
                >
                  {label} ({filterMap(map.rows, id).length})
                </Link>
              ))}
            </p>
          </nav>
          {shown.length === 0 ? (
            <p className="muted">{t('standards.coverageFilterEmpty')}</p>
          ) : (
            <ul className="map-rows" aria-label={t('standards.mapTitle')}>
              {shown.map((row) => (
                <Standard
                  key={row.standard.code}
                  locale={locale}
                  classId={cls.id}
                  row={row}
                  day={day}
                />
              ))}
            </ul>
          )}
        </>
      )}
      <p className="hint">{t('standards.mapRules', { percent: onTrackPercent })}</p>
      {map.otherCodes === 0 ? null : (
        <p className="hint">
          {t('standards.mapOther', { count: map.otherCodes })}{' '}
          <Link href={`${base}/standards`}>{t('standards.coverageOpen')}</Link>
        </p>
      )}
    </section>
  );
}
