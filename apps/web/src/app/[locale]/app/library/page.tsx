import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  assistantSubjects,
  gradeLevels,
  isLanguage,
  sharedKinds,
  sharedOrders,
  type SharedResource,
} from '@thp/domain';
import { createTranslator, localeInfo, locales } from '@thp/i18n';
import { stopSharingAction } from '../../../_lib/library-actions.ts';
import { LibraryButton } from '../../../../components/library-forms.tsx';
import { SharedCard, SharedStatus, sharedFacts } from '../../../../components/library-view.tsx';
import { getAppContainer } from '../../../../container.ts';
import { libraryQuery, sharePath } from '../../../../server/library-view.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const steps = [
  'skills.libraryStep1',
  'skills.libraryStep2',
  'skills.libraryStep3',
  'skills.libraryStep4',
] as const;

const doneKeys = {
  shared: 'skills.libraryDone_shared',
  pending: 'skills.libraryDone_pending',
  stopped: 'skills.libraryDone_stopped',
} as const;

const isDone = (value: unknown): value is keyof typeof doneKeys =>
  typeof value === 'string' && value in doneKeys;

/**
 * TeacherHubPro 2.0 shared library: plans, games, rubrics and projects teachers shared with
 * their school or (after review) with every teacher, and the teacher's own shares.
 */
export default async function LibraryPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const teacherLanguage = isLanguage(user.language) ? user.language : 'en';
  const { filter, order, language } = libraryQuery(query, teacherLanguage);
  const { results, mine } = await getAppContainer().browseLibrary.execute({
    actor: user,
    filter,
    order,
  });
  const base = `/${locale}/app/library`;
  const mineTab = query.tab === 'mine';
  const filtered =
    Object.keys(filter).some((key) => key !== 'language') || language !== teacherLanguage;

  return (
    <section className="stack library-page">
      <header className="page-hero card library-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.libraryEyebrow')}</p>
          <h1>{t('skills.libraryNav')}</h1>
          <p>{t('skills.libraryIntro')}</p>
        </div>
      </header>
      {isDone(query.done) ? (
        <p className="notice" role="status">
          {t(doneKeys[query.done])}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="library-steps-heading">
        <h2 id="library-steps-heading">{t('skills.libraryStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>

      <nav className="actions library-tabs" aria-label={t('skills.libraryNav')}>
        <Link href={base} className="chip" aria-current={mineTab ? undefined : 'page'}>
          {t('skills.libraryTabBrowse')}
        </Link>
        <Link
          href={`${base}?tab=mine`}
          className="chip"
          aria-current={mineTab ? 'page' : undefined}
        >
          {t('skills.libraryTabMine', { count: String(mine.length) })}
        </Link>
      </nav>

      {mineTab ? (
        <MyShares locale={locale} mine={mine} />
      ) : (
        <>
          <form className="card library-filters" method="get" action={base} role="search">
            <h2 className="visually-hidden">{t('skills.libraryFiltersTitle')}</h2>
            <div className="field">
              <label htmlFor="library-q">{t('skills.librarySearch')}</label>
              <input id="library-q" name="q" type="search" defaultValue={filter.text ?? ''} />
            </div>
            <div className="field">
              <label htmlFor="library-kind">{t('skills.libraryKind')}</label>
              <select id="library-kind" name="kind" defaultValue={filter.kind ?? ''}>
                <option value="">{t('skills.libraryKindAny')}</option>
                {sharedKinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {t(`skills.libraryKind_${kind}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="library-subject">{t('skills.librarySubject')}</label>
              <select id="library-subject" name="subject" defaultValue={filter.subject ?? ''}>
                <option value="">{t('skills.librarySubjectAny')}</option>
                {assistantSubjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {t(`assistant.subject_${subject}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="library-grade">{t('skills.libraryGrade')}</label>
              <select id="library-grade" name="grade" defaultValue={filter.grade ?? ''}>
                <option value="">{t('skills.libraryGradeAny')}</option>
                {gradeLevels.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade === 'K' ? t('drafts.grade_K') : t('skills.libraryGradeN', { grade })}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="library-language">{t('skills.libraryLanguage')}</label>
              <select id="library-language" name="language" defaultValue={language}>
                <option value="all">{t('skills.libraryLanguageAll')}</option>
                {locales.map((code) => (
                  <option key={code} value={code} lang={code}>
                    {localeInfo[code].nativeName}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="library-standard">{t('skills.libraryStandard')}</label>
              <input
                id="library-standard"
                name="standard"
                defaultValue={filter.standard ?? ''}
                aria-describedby="library-standard-hint"
              />
              <p id="library-standard-hint" className="hint">
                {t('skills.libraryStandardHint')}
              </p>
            </div>
            <div className="field">
              <label htmlFor="library-order">{t('skills.libraryOrder')}</label>
              <select id="library-order" name="order" defaultValue={order}>
                {sharedOrders.map((value) => (
                  <option key={value} value={value}>
                    {t(`skills.libraryOrder_${value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-actions library-filter-actions">
              <button type="submit" className="button">
                {t('skills.libraryApply')}
              </button>
              {filtered ? (
                <Link href={base} className="button secondary">
                  {t('skills.libraryClear')}
                </Link>
              ) : null}
            </div>
          </form>
          <p className="hint" role="status" data-testid="library-count">
            {t('skills.libraryResults', { count: String(results.length) })}
          </p>
          {results.length === 0 ? (
            <p className="card muted">{t('skills.libraryNone')}</p>
          ) : (
            <ul className="library-grid" aria-label={t('skills.libraryTabBrowse')}>
              {results.map((card) => (
                <SharedCard
                  key={card.resource.id}
                  locale={locale}
                  resource={card.resource}
                  author={card.author}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function MyShares(props: {
  readonly locale: (typeof locales)[number];
  readonly mine: readonly SharedResource[];
}) {
  const { locale, mine } = props;
  const t = createTranslator(locale);
  if (mine.length === 0) return <p className="card muted">{t('skills.libraryMineNone')}</p>;
  return (
    <ul
      className="stack library-mine"
      aria-label={t('skills.libraryTabMine', { count: String(mine.length) })}
    >
      {mine.map((resource) => (
        <li key={resource.id} className="card library-mine-row" data-testid="library-mine-row">
          <div className="library-mine-head">
            <div>
              <p className={`library-kind library-kind-label-${resource.content.kind}`}>
                {t(`skills.libraryKind_${resource.content.kind}`)} ·{' '}
                {t(`skills.libraryAudience_${resource.audience}`)}
              </p>
              <h3 lang={resource.language}>
                <Link href={`/${locale}/app/library/${resource.id}`}>{resource.title}</Link>
              </h3>
              <p className="library-facts">{sharedFacts(resource, t).join(' · ')}</p>
            </div>
            <SharedStatus resource={resource} t={t} />
          </div>
          {resource.reviewNote === null ? null : (
            <p className="library-review-note">
              {t('skills.libraryReviewNote', { note: resource.reviewNote })}
            </p>
          )}
          <div className="library-mine-actions">
            <span className="hint">
              {t('skills.libraryCopies', { count: String(resource.copies) })}
            </span>
            {resource.status === 'hidden' ? null : (
              <Link
                className="button secondary"
                href={sharePath(locale, resource.content.kind, resource.sourceId)}
              >
                {t('skills.libraryUpdate')}
              </Link>
            )}
            <LibraryButton
              action={stopSharingAction}
              values={{ locale, shareId: resource.id }}
              label={t('skills.libraryStop')}
              tone="danger"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
