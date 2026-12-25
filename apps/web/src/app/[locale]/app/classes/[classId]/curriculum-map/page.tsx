import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  filterMap,
  linksEarlierSkills,
  mapFilters,
  onTrackPercent,
  type ClassId,
  type LocalDate,
  type MapBasis,
  type MapFilter,
  type MapRow,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { MapBasisForm } from '../../../../../../components/map-basis-form.tsx';
import { MapStats } from '../../../../../../components/map-stats.tsx';
import { MapTiming } from '../../../../../../components/map-timing.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import {
  basisName,
  mapFilterOf,
  monthNames,
  reviewHref,
  scheduleHref,
} from '../../../../../../server/curriculum-map-view.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { gradeOf, subjectOf } from '../../../../../../server/reteach-prefill.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import {
  chooseClassMapAction,
  chooseEarlierSkillAction,
  markStandardTaughtAction,
} from '../../../../../_lib/curriculum-map-actions.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<{ show?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** What to do on the map, in the order a teacher does it. */
const steps = ['standards.mapStep1', 'standards.mapStep2', 'standards.mapStep3'] as const;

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

/** The standards of the grade before that could help, for the teacher to choose from. */
function EarlierSkills(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly basis: MapBasis;
  readonly row: MapRow;
}) {
  const { locale, row } = props;
  const t = createTranslator(locale);
  const { code } = row.standard;
  // The chosen ones stay in sight; the rest open on request, so a whole grade stays short.
  const chosen = row.earlier.filter((skill) => skill.chosen);
  const others = row.earlier.filter((skill) => !skill.chosen);
  const item = ({ standard, chosen: isChosen }: MapRow['earlier'][number]) => (
    <li key={standard.code} className={`earlier-skill ${isChosen ? 'is-chosen' : ''}`}>
      <p className="map-standard">
        <span className="standard-chip">{standard.code}</span>
        {standard.description === null ? null : <span> {standard.description}</span>}
      </p>
      <div className="earlier-actions">
        {isChosen ? (
          <>
            <span className="earlier-chosen">✓ {t('standards.earlierChosen')}</span>
            <Link
              className="button secondary map-teach"
              href={reviewHref(locale, props.basis, code, standard)}
              aria-label={t('standards.earlierPlanFor', { earlier: standard.code })}
            >
              {t('standards.earlierPlan')}
            </Link>
          </>
        ) : null}
        <form action={chooseEarlierSkillAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="classId" value={props.classId} />
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name="earlier" value={standard.code} />
          <input type="hidden" name="chosen" value={isChosen ? 'no' : 'yes'} />
          <button
            type="submit"
            className={isChosen ? 'link-button' : 'button secondary map-teach'}
            aria-label={t(isChosen ? 'standards.earlierRemoveFor' : 'standards.earlierChooseFor', {
              earlier: standard.code,
              code,
            })}
          >
            {t(isChosen ? 'standards.earlierRemove' : 'standards.earlierChoose')}
          </button>
        </form>
      </div>
    </li>
  );
  return (
    <div className="earlier-skills">
      {chosen.length === 0 ? null : <ul className="earlier-list">{chosen.map(item)}</ul>}
      {others.length === 0 ? null : (
        <details>
          <summary>{t('standards.earlierTitle', { count: others.length })}</summary>
          <p className="hint">{t('standards.earlierHint')}</p>
          <ul className="earlier-list">{others.map(item)}</ul>
        </details>
      )}
    </div>
  );
}

function Standard(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly basis: MapBasis;
  readonly months: Readonly<Record<number, string>>;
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
      <div className="map-about">
        <p className="map-standard">
          <span className="standard-chip">{code}</span>
          {description === null ? null : <span> {description}</span>}
        </p>
        {row.timing === null ? null : (
          <MapTiming
            timing={row.timing}
            name={t(`standards.mapTiming_${row.timing}`)}
            detail={
              row.month === null
                ? null
                : t('standards.mapMonth', { month: props.months[row.month] ?? '' })
            }
          />
        )}
      </div>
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
      {row.earlier.length === 0 ? null : (
        <EarlierSkills locale={locale} classId={props.classId} basis={props.basis} row={row} />
      )}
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
    app.getClassMap.execute({
      actor: user,
      classId: classId as ClassId,
      timeZone: await teacherTimeZone(),
    }),
    app.getStandardsBook.execute({ actor: user }),
  ]);
  if (!found.ok) notFound();
  const { cls, chosen, maySchedule } = found.value;
  const said = subjectOf(cls.subject);
  const base = `/${locale}/app/classes/${cls.id}`;
  const form = (start: { subject: string; grade: string; course?: string }, main: string) => (
    <MapBasisForm
      locale={locale}
      label={t('standards.mapChoose')}
      action={chooseClassMapAction}
      hidden={{ classId: cls.id }}
      hints={{ list: t('standards.mapListHint'), course: t('standards.mapCourseHint') }}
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
    ...mapFilters
      .filter((id) => id !== 'behind' || map.scheduled)
      .map((id) => ({ id, label: t(`standards.mapFilter_${id}`) })),
  ];
  const needsWork = filterMap(map.rows, 'needs_work');
  const codes = map.rows.map(({ standard }) => standard.code);
  const suggestsNone = needsWork.length > 0 && !linksEarlierSkills(basis, codes);
  const months = monthNames(locale);
  return (
    <section className="stack curriculum-map">
      {back}
      <header className="page-hero card school-hero">
        {heading}
        <ol className="map-steps">
          {steps.map((step) => (
            <li key={step}>{t(step)}</li>
          ))}
        </ol>
        <MapStats locale={locale} summary={map.summary} />
        {map.scheduled ? (
          <p className={`map-pace ${map.summary.behind > 0 ? 'is-behind' : ''}`}>
            {t('standards.mapBehind', { count: map.summary.behind })}
          </p>
        ) : (
          <div className="map-pace map-no-schedule">
            <p>
              {t('standards.mapNoSchedule')}{' '}
              {t(maySchedule ? 'standards.scheduleOpenHint' : 'standards.mapNoScheduleOthers')}
            </p>
            {maySchedule ? (
              <Link className="button secondary" href={scheduleHref(locale, basis, cls.id)}>
                {t('standards.scheduleOpen')}
              </Link>
            ) : null}
          </div>
        )}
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
                  basis={basis}
                  months={months}
                  row={row}
                  day={day}
                />
              ))}
            </ul>
          )}
        </>
      )}
      <p className="hint">{t('standards.mapRules', { percent: onTrackPercent })}</p>
      {map.scheduled ? <p className="hint">{t('standards.mapTimingRules')}</p> : null}
      {suggestsNone ? <p className="hint">{t('standards.earlierNone')}</p> : null}
      {map.otherCodes === 0 ? null : (
        <p className="hint">
          {t('standards.mapOther', { count: map.otherCodes })}{' '}
          <Link href={`${base}/standards`}>{t('standards.coverageOpen')}</Link>
        </p>
      )}
    </section>
  );
}
