import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { StartCourseForm } from '../../../../../components/courses/course-forms.tsx';
import { TrialAiNotice } from '../../../../../components/trial-ai-notice.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

export default async function NewCoursePage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  const book = await getAppContainer().getStandardsBook.execute({ actor: user });

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/courses`}>← {t('courses.back')}</Link>
      </p>
      <h1>{t('courses.create')}</h1>
      <TrialAiNotice locale={locale} />
      <p>{t('courses.newIntro')}</p>
      <StartCourseForm
        locale={locale}
        standardsList={{ main: school.standardsList, ownName: book.lists.own?.name ?? null }}
      />
    </section>
  );
}
