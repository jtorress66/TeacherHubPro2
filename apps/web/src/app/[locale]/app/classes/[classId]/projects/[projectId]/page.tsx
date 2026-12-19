import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ProjectId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import {
  AssignProjectForm,
  DeleteProjectForm,
  ProjectEditor,
} from '../../../../../../../components/project-forms.tsx';
import { ProjectBrief } from '../../../../../../../components/project-view.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { sharePath } from '../../../../../../../server/library-view.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string; projectId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const doneKeys = {
  saved: 'skills.projectSaved',
  assigned: 'skills.projectAssignedDone',
} as const;

/**
 * TeacherHubPro 2.0: one real-world project. A draft is a form beside a preview of what students
 * will see; assigning it makes it an assignment the class sees and the teacher grades.
 */
export default async function ProjectPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { projectId } = await props.params;
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const found = await getAppContainer().getProject.execute({
    actor: user,
    projectId: projectId as ProjectId,
  });
  if (!found.ok) notFound();
  const { cls, project, standards, categories } = found.value;
  const classPage = `/${locale}/app/classes/${cls.id}`;
  const done = typeof query.done === 'string' ? query.done : '';
  const doneKey = done in doneKeys ? doneKeys[done as keyof typeof doneKeys] : null;
  const projectName = t('gradebook.standard_project').toLowerCase();
  const category =
    categories.find((c) => c.name.toLowerCase() === projectName)?.id ?? categories[0]?.id ?? '';
  const draft = project.status === 'draft';

  return (
    <section className="stack">
      <p>
        <Link href={`${classPage}/projects`}>{t('skills.projectBack')}</Link>
      </p>
      <header className="page-hero card project-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.projectEyebrow')}</p>
          <h1 lang={project.language}>{project.title}</h1>
          <p>
            {standards.map((standard) => (
              <span
                key={standard.code}
                className="standard-chip"
                title={standard.description ?? ''}
              >
                {standard.code}
              </span>
            ))}
          </p>
          <p className="muted">{cls.name}</p>
          {project.ownerId === user.id ? (
            <p>
              <Link className="button secondary" href={sharePath(locale, 'project', project.id)}>
                {t('skills.libraryShareButton')}
              </Link>
            </p>
          ) : null}
        </div>
        <p className={`project-status is-${project.status}`} data-testid="project-status">
          {t(`skills.projectStatus_${project.status}`)}
        </p>
      </header>
      {doneKey === null ? null : (
        <p className="notice" role="status">
          {t(doneKey)}
        </p>
      )}
      <p className="notice">
        {draft ? t('skills.projectDraftNote') : t('skills.projectAssignedNote')}{' '}
        {project.assignmentId === null ? null : (
          <Link href={`${classPage}/assignments/${project.assignmentId}`}>
            {t('skills.projectOpenAssignment')}
          </Link>
        )}
      </p>
      <div className="project-workspace">
        {draft ? (
          <div className="stack">
            <ProjectEditor locale={locale} classId={cls.id} project={project} />
            <AssignProjectForm
              locale={locale}
              classId={cls.id}
              projectId={project.id}
              categories={categories.map((c) => ({ id: c.id, name: c.name }))}
              category={category}
            />
            <DeleteProjectForm locale={locale} classId={cls.id} projectId={project.id} />
          </div>
        ) : null}
        <aside className="card stack project-preview" aria-labelledby="project-preview-heading">
          <h2 id="project-preview-heading">{t('skills.projectPreview')}</h2>
          <ProjectBrief
            locale={locale}
            language={project.language}
            days={project.days}
            materials={project.materials}
            criteria={project.criteria}
            level={3}
            intro={
              <div className="stack project-scenario">
                <p className="profile-eyebrow" lang={locale}>
                  {t('skills.projectStudentEyebrow')}
                </p>
                <h3>{project.title}</h3>
                <p>{project.scenario}</p>
                <ol className="project-parts">
                  {project.deliverables.map((part) => (
                    <li key={part}>{part}</li>
                  ))}
                </ol>
              </div>
            }
          />
        </aside>
      </div>
    </section>
  );
}
