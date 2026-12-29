import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import type { JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../../../components/job-progress.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; jobId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** Waits for the suggested outline, then opens the course. Only who asked can open this page. */
export default async function CourseProgressPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { jobId } = await props.params;
  const { user } = await requireUser(locale);
  const job = await getAppContainer().getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const base = `/${locale}/app/courses`;
  if (job.value.status === 'completed') {
    const courseId = (job.value.result as { courseId?: unknown } | null)?.courseId;
    redirect(typeof courseId === 'string' ? `${base}/${courseId}` : base);
  }

  return (
    <section className="stack">
      <h1>{t('courses.create')}</h1>
      <JobProgress
        locale={locale}
        jobId={job.value.id}
        retryHref={`${base}/new`}
        labels={{
          working: t('courses.suggesting'),
          failed: t('drafts.failed'),
          tryAgain: t('drafts.tryAgain'),
          open: t('courses.open'),
        }}
      />
    </section>
  );
}
