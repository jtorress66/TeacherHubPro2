import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../../../../../components/job-progress.tsx';
import { SupportPlanForm } from '../../../../../../../../components/support-plan-forms.tsx';
import { getAppContainer } from '../../../../../../../../container.ts';
import { requireUser } from '../../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string; jobId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * TeacherHubPro 2.0: waits for the AI, then shows its support plan for one skill group as a
 * form. The teacher changes any part and approves it; nothing is saved before that.
 */
export default async function SupportPlanDraftPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, jobId } = await props.params;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const job = await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const skillsHref = `/${locale}/app/classes/${classId}/skills`;
  const back = (
    <p>
      <Link href={skillsHref}>← {t('skills.planBack')}</Link>
    </p>
  );

  if (job.value.status !== 'completed') {
    return (
      <section className="stack">
        {back}
        <h1>{t('skills.planTitle')}</h1>
        <JobProgress
          locale={locale}
          jobId={job.value.id}
          retryHref={skillsHref}
          labels={{
            working: t('skills.planWorking'),
            failed: t('drafts.failed'),
            tryAgain: t('drafts.tryAgain'),
            open: t('skills.planTitle'),
          }}
        />
      </section>
    );
  }

  const found = await app.getSupportPlanDraft.execute({
    actor: user,
    jobId: job.value.id,
    timeZone: await teacherTimeZone(),
  });
  if (!found.ok || found.value.cls.id !== classId) notFound();
  const { cls, standard, level, students, draft, members, reviewDate } = found.value;

  return (
    <section className="stack">
      {back}
      <header className={`page-hero card skill-${level}`}>
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.planEyebrow')}</p>
          <h1>{t('skills.planTitle')}</h1>
          <p>
            <span className="standard-chip">{standard.code}</span>
            {standard.description === null ? null : (
              <span className="hint standard-description"> {standard.description}</span>
            )}
          </p>
          <p className="muted">
            {cls.name} ·{' '}
            {t('skills.planFor', { group: t(`skills.group_${level}`), count: students })}
          </p>
        </div>
      </header>
      <p className="notice">{t('skills.planDraftNote')}</p>
      <SupportPlanForm
        locale={locale}
        classId={cls.id}
        standard={standard.code}
        level={level}
        draft={draft}
        members={members}
        reviewDate={reviewDate}
      />
    </section>
  );
}
