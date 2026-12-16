import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { AssignmentForm } from '../../../../../../components/gradebook-forms.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { addStandardCategoriesAction } from '../../../../../_lib/gradebook-actions.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; classId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * A class's assignments in one place: make a new one, and see each one's due date, whether
 * students can see it, its questions and who has handed it in.
 */
export default async function ClassAssignmentsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const input = { actor: user, classId: classId as ClassId };
  const [gradebook, listed] = await Promise.all([
    app.getGradebook.execute(input),
    app.listAssignmentSummaries.execute(input),
  ]);
  if (!gradebook.ok || !listed.ok) notFound();
  const { cls, editable, categories } = gradebook.value;
  const { studentCount, assignments } = listed.value;
  const base = `/${locale}/app/classes/${cls.id}`;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <section className="stack">
      <p>
        <Link href={base}>← {t('gradebook.backToClass')}</Link>
      </p>
      <h1>
        {t('assignmentsPage.title')}: {cls.name}
      </h1>
      <p>{t('assignmentsPage.steps')}</p>
      <p className="actions">
        <Link href={`${base}/gradebook`} className="button secondary">
          {t('gradebook.open')}
        </Link>
        <Link href={`${base}/student-links`} className="button secondary">
          {t('studentLinks.open')}
        </Link>
      </p>

      {editable ? (
        <section className="card stack" aria-labelledby="new-assignment-heading">
          <h2 id="new-assignment-heading">{t('gradebook.newAssignment')}</h2>
          {categories.length === 0 ? (
            <>
              <p className="muted">{t('assignmentsPage.needCategories')}</p>
              <form action={addStandardCategoriesAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="classId" value={cls.id} />
                <button type="submit" className="button">
                  {t('gradebook.useStandard')}
                </button>
              </form>
            </>
          ) : (
            <AssignmentForm
              locale={locale}
              classId={cls.id}
              categories={categories}
              openQuestions
            />
          )}
        </section>
      ) : null}

      <section className="stack" aria-labelledby="assignment-list-heading">
        <h2 id="assignment-list-heading">
          {t('assignmentsPage.listTitle', { count: assignments.length })}
        </h2>
        {assignments.length === 0 ? (
          <p className="muted">{t('assignmentsPage.none')}</p>
        ) : (
          <ul className="list assignment-list" aria-label={t('assignmentsPage.title')}>
            {assignments.map((row) => {
              const { assignment } = row;
              const page = `${base}/assignments/${assignment.id}`;
              return (
                <li key={assignment.id} className="assignment-item">
                  <h3>
                    <Link href={page}>{assignment.title}</Link>
                  </h3>
                  <p className="muted">
                    {assignment.dueDate === null
                      ? t('assignmentsPage.noDue')
                      : t('assignmentsPage.due', {
                          date: day.format(new Date(`${assignment.dueDate}T00:00:00Z`)),
                        })}
                    {' · '}
                    {categoryName.get(assignment.categoryId)}
                    {' · '}
                    {t('assignmentsPage.points', { points: assignment.points })}
                  </p>
                  <p>
                    <span className={row.ready ? 'badge' : 'badge notice'}>
                      {row.ready ? t('assignmentsPage.ready') : t('assignmentsPage.notReady')}
                    </span>{' '}
                    {t('assignmentsPage.questions', { count: row.questionCount })}
                    {' · '}
                    {t('assignmentsPage.handedIn', { count: row.handedIn, total: studentCount })}
                    {row.toReview > 0
                      ? ` · ${t('assignmentsPage.toReview', { count: row.toReview })}`
                      : null}
                  </p>
                  {school.preview && assignment.standards.length > 0 ? (
                    <p className="muted">
                      {t('assignmentsPage.standards', { codes: assignment.standards.join(', ') })}
                    </p>
                  ) : null}
                  <p className="actions">
                    <Link
                      href={page}
                      className="button secondary"
                      aria-label={t('assignmentsPage.openOne', { title: assignment.title })}
                    >
                      {t('assignmentsPage.openShort')}
                    </Link>
                    <Link
                      href={`${page}/questions`}
                      className="button secondary"
                      aria-label={t('assignmentsPage.questionsFor', { title: assignment.title })}
                    >
                      {t('questions.open')}
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
