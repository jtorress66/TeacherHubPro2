import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { SharedResourceId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { CopyForm, ReportForm } from '../../../../../components/library-forms.tsx';
import {
  SharedPreview,
  SharedStatus,
  sharedFacts,
} from '../../../../../components/library-view.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { sharePath } from '../../../../../server/library-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ readonly shareId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One share: what is inside, who shared it, and Make a copy (or Report a problem). */
export default async function SharedResourcePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { shareId } = await props.params;
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const found = await getAppContainer().getSharedResource.execute({
    actor: user,
    id: shareId as SharedResourceId,
  });
  if (!found.ok) notFound();
  const { resource, author, own, canReport, reported, classes } = found.value;
  const kind = resource.content.kind;

  return (
    <section className="stack library-page">
      <p>
        <Link href={`/${locale}/app/library`}>{t('skills.libraryBack')}</Link>
      </p>
      <header className="page-hero card library-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t(`skills.libraryKind_${kind}`)}</p>
          <h1 lang={resource.language}>{resource.title}</h1>
          {resource.summary === null ? null : <p lang={resource.language}>{resource.summary}</p>}
          <p className="library-facts">{sharedFacts(resource, t).join(' · ')}</p>
          <p className="library-meta">
            <span data-testid="library-author">{t('skills.libraryBy', { name: author })}</span>
            <span>{t('skills.libraryCopies', { count: String(resource.copies) })}</span>
          </p>
        </div>
      </header>
      {query.done === 'reported' ? (
        <p className="notice" role="status">
          {t('skills.libraryDone_reported')}
        </p>
      ) : null}
      <div className="library-detail">
        <section className="card stack" aria-labelledby="library-inside-heading">
          <h2 id="library-inside-heading">{t('skills.libraryPreviewTitle')}</h2>
          {resource.standards.length === 0 ? null : (
            <p className="library-standards">
              <span>{t('skills.libraryStandards')}:</span>{' '}
              {resource.standards.map((code) => (
                <code key={code}>{code}</code>
              ))}
            </p>
          )}
          <SharedPreview resource={resource} t={t} />
        </section>
        <aside className="card stack library-side" aria-labelledby="library-use-heading">
          <h2 id="library-use-heading">{t('skills.libraryUseTitle')}</h2>
          {own ? (
            <>
              <p>
                <SharedStatus resource={resource} t={t} />{' '}
                {t(`skills.libraryAudience_${resource.audience}`)}
              </p>
              {resource.reviewNote === null ? null : (
                <p className="library-review-note">
                  {t('skills.libraryReviewNote', { note: resource.reviewNote })}
                </p>
              )}
              {resource.status === 'hidden' ? null : (
                <Link
                  className="button secondary"
                  href={sharePath(locale, kind, resource.sourceId)}
                >
                  {t('skills.libraryUpdate')}
                </Link>
              )}
            </>
          ) : null}
          {resource.status === 'shared' ? (
            <CopyForm
              locale={locale}
              shareId={resource.id}
              classes={kind === 'project' ? classes : null}
            />
          ) : null}
          {canReport ? <ReportForm locale={locale} shareId={resource.id} /> : null}
          {reported ? <p className="hint">{t('skills.libraryReported')}</p> : null}
        </aside>
      </div>
    </section>
  );
}
