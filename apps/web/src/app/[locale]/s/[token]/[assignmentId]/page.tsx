import type { Metadata } from 'next';
import Link from 'next/link';
import type { AssignmentId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ProjectBrief } from '../../../../../components/project-view.tsx';
import { StudentAssignment } from '../../../../../components/student-assignment.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; token: string; assignmentId: string }>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** One assignment to answer from a student's link: questions without answers, and files. */
export default async function StudentAssignmentPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token, assignmentId } = await props.params;
  const app = getAppContainer();
  const key = { token, assignmentId: assignmentId as AssignmentId };
  const [found, project, tools] = await Promise.all([
    app.getStudentAssignment.execute(key),
    app.getStudentProject.execute(key),
    app.getStudentTools.execute({ key: { token } }),
  ]);
  if (!found.ok) {
    return (
      <main className="student-page">
        <p role="alert" className="alert">
          {t('student.notFound')}
        </p>
      </main>
    );
  }

  return (
    <main className="student-page stack">
      <p>
        <Link href={`/${locale}/s/${token}`}>← {t('student.back')}</Link>
      </p>
      <StudentAssignment
        locale={locale}
        view={found.value}
        token={token}
        tools={tools.ok ? tools.value : null}
        fileHref={(fileId) => `/api/s/${token}/attachments/${fileId}`}
        brief={
          project.ok ? (
            <section className="card stack project-student" aria-labelledby="project-heading">
              <p className="profile-eyebrow" id="project-heading">
                {t('skills.projectStudentEyebrow')}
              </p>
              <ProjectBrief
                locale={locale}
                language={project.value.language}
                days={project.value.days}
                materials={project.value.materials}
                criteria={project.value.criteria}
              />
            </section>
          ) : null
        }
      />
    </main>
  );
}
