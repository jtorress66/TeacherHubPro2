import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { StudentFinder } from '../../../../components/student-finder.tsx';
import { CreateClassStep, NextStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * Student 360 in the menu: every student of the classes the teacher manages (a school admin,
 * the school's), searchable and filtered by class, each opening their Student 360.
 */
export default async function StudentsPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const classes = await app.listClasses.execute({ actor: user });
  const rosters = await Promise.all(
    classes.map(async (cls) => {
      const roster = await app.listStudents.execute({ actor: user, classId: cls.id });
      return roster.ok ? roster.value : [];
    }),
  );
  const students = rosters.flat().map((student) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    classId: student.classId,
  }));

  return (
    <section className="stack">
      <header className="page-hero card">
        <div className="page-hero-text">
          <p className="profile-eyebrow">TeacherHubPro</p>
          <h1>{t('student360.finderTitle')}</h1>
          <p className="hint">{t('student360.finderIntro')}</p>
          <p className="muted">
            {t('student360.finderCount', { students: students.length, classes: classes.length })}
          </p>
        </div>
      </header>
      {students.length === 0 ? (
        classes.length === 0 ? (
          <CreateClassStep locale={locale} />
        ) : (
          <NextStep
            text={t('student360.finderEmpty')}
            actions={classes.map((cls) => ({
              href: `/${locale}/app/classes/${cls.id}#add-students`,
              label: `${t('classes.addStudents')}: ${cls.name}`,
            }))}
          />
        )
      ) : (
        <StudentFinder
          locale={locale}
          classes={classes.map((cls) => ({ id: cls.id, name: cls.name }))}
          students={students}
        />
      )}
    </section>
  );
}
