import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { ClassId, JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../../../components/job-progress.tsx';
import { NewProjectForm } from '../../../../../../components/project-forms.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const one = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : '';

const steps = [
  'skills.projectStep1',
  'skills.projectStep2',
  'skills.projectStep3',
  'skills.projectStep4',
] as const;

/**
 * TeacherHubPro 2.0: a class's real-world projects. The teacher asks the AI for a draft on the
 * class's standards, then opens each draft to edit and assign it.
 */
export default async function ClassProjectsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const found = await app.listClassProjects.execute({ actor: user, classId: classId as ClassId });
  if (!found.ok) notFound();
  const { cls, projects, suggestions } = found.value;
  const page = `/${locale}/app/classes/${cls.id}/projects`;
  const jobId = one(query.job);
  const job =
    jobId === '' ? null : await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (job?.ok === true && job.value.status === 'completed') {
    const made = job.value.result as { readonly projectId?: string } | null;
    if (made?.projectId !== undefined) redirect(`${page}/${made.projectId}`);
  }
  const waiting = job?.ok === true && job.value.status !== 'completed';
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: await teacherTimeZone(),
  });

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${cls.id}`}>{t('skills.helperBackToClass')}</Link>
      </p>
      <header className="page-hero card project-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.projectEyebrow')}</p>
          <h1>{t('skills.projectNav')}</h1>
          <p className="muted">{cls.name}</p>
          <p>{t('skills.projectIntro')}</p>
        </div>
      </header>
      {one(query.done) === 'deleted' ? (
        <p className="notice" role="status">
          {t('skills.projectDeleted')}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="project-steps-heading">
        <h2 id="project-steps-heading">{t('skills.projectStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>
      <div className="project-layout">
        {waiting ? (
          <JobProgress
            locale={locale}
            jobId={job.value.id}
            retryHref={page}
            labels={{
              working: t('skills.projectWorking'),
              failed: t('drafts.failed'),
              tryAgain: t('drafts.tryAgain'),
              open: t('skills.projectNav'),
            }}
          />
        ) : (
          <NewProjectForm
            locale={locale}
            classId={cls.id}
            suggestions={suggestions}
            learningSupports
          />
        )}
        <section className="stack" aria-labelledby="project-list-heading">
          <h2 id="project-list-heading">{t('skills.projectList')}</h2>
          {projects.length === 0 ? (
            <p className="card hint">{t('skills.projectNone')}</p>
          ) : (
            <ul className="project-list">
              {projects.map((project) => (
                <li key={project.id} className="card project-item" data-testid="project-item">
                  <div className="project-item-head">
                    <Link
                      href={`${page}/${project.id}`}
                      className="project-item-title"
                      lang={project.language}
                    >
                      {project.title}
                    </Link>
                    <span className={`project-status is-${project.status}`}>
                      {t(`skills.projectStatus_${project.status}`)}
                    </span>
                  </div>
                  <p className="project-item-meta">
                    {project.standards.map((code) => (
                      <span key={code} className="standard-chip">
                        {code}
                      </span>
                    ))}
                    <span className="muted small">
                      {t('skills.projectDayCount', { count: project.days.length })} ·{' '}
                      {t('skills.projectCreated', { date: day.format(project.createdAt) })}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
