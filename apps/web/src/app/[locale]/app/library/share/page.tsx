import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { assistantSubjects, gradeLevels, isSharedKind } from '@thp/domain';
import { createTranslator, localeInfo, locales } from '@thp/i18n';
import { LibraryFindings, ShareForm } from '../../../../../components/library-forms.tsx';
import { SharedStatus } from '../../../../../components/library-view.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { workPath } from '../../../../../server/library-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** Sharing one of the teacher's own plans, games, rubrics or projects with colleagues. */
export default async function SharePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const kind = typeof query.kind === 'string' ? query.kind : '';
  const sourceId = typeof query.id === 'string' ? query.id : '';
  if (!isSharedKind(kind) || sourceId === '') notFound();
  const found = await getAppContainer().prepareShare.execute({ actor: user, kind, sourceId });
  if (!found.ok) notFound();
  const form = found.value;
  const editPath = workPath(locale, kind, sourceId, form.classId);

  return (
    <section className="stack library-page">
      <p>
        <Link href={`/${locale}/app/library`}>{t('skills.libraryBack')}</Link>
      </p>
      <header className="page-hero card library-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t(`skills.libraryKind_${kind}`)}</p>
          <h1>{t('skills.libraryShareTitle')}</h1>
          <p>{t('skills.libraryShareIntro')}</p>
        </div>
      </header>
      {form.existing === null ? null : (
        <p className="notice library-existing" role="status">
          <SharedStatus resource={form.existing} t={t} />{' '}
          {t('skills.libraryAlreadyShared', {
            audience: t(`skills.libraryAudience_${form.existing.audience}`),
          })}
        </p>
      )}
      {form.hasPictures ? <p className="notice">{t('skills.libraryPicturesNote')}</p> : null}
      <LibraryFindings locale={locale} findings={form.findings} editPath={editPath} />
      <ShareForm
        locale={locale}
        editPath={editPath}
        values={{
          kind,
          sourceId,
          title: form.title,
          summary: form.summary,
          subject: form.subject,
          grade: form.grade,
          language: form.language,
          audience: form.audience,
        }}
        subjects={assistantSubjects.map((s) => ({ id: s, name: t(`assistant.subject_${s}`) }))}
        grades={gradeLevels.map((g) => ({
          id: g,
          name: g === 'K' ? t('drafts.grade_K') : t('skills.libraryGradeN', { grade: g }),
        }))}
        languages={locales.map((code) => ({ id: code, name: localeInfo[code].nativeName }))}
      />
    </section>
  );
}
