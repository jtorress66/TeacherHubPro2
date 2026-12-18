import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { HelperChat } from '../../../../../components/study-helper-chat.tsx';
import { AskHelperForm } from '../../../../../components/study-helper-forms.tsx';
import { PrepRefresher } from '../../../../../components/prep-forms.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; token: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * TeacherHubPro 2.0: the student's study helper, opened from their personal link. It guides with
 * hints and questions about their class's current topics; their teacher reads every chat.
 */
export default async function StudyHelperPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token } = await props.params;
  const query = await props.searchParams;
  const opened = await getAppContainer().openStudyHelper.execute({ token });
  if (!opened.ok) {
    if ('code' in opened.error && opened.error.code === 'not_found') notFound();
    return (
      <main className="student-page">
        <p role="alert" className="alert">
          {'code' in opened.error && opened.error.code === 'plan_ended'
            ? t('errors.plan_ended')
            : t('student.notFound')}
        </p>
      </main>
    );
  }
  const helper = opened.value;
  const asked = typeof query.topic === 'string' ? query.topic : '';
  const topic =
    helper.topics.find((item) => item.code === asked)?.code ??
    helper.turns.at(-1)?.standard ??
    helper.topics[0]?.code ??
    '';

  return (
    <main className="student-page stack helper-page">
      <p>
        <Link href={`/${locale}/s/${token}`}>{t('skills.helperBack')}</Link>
      </p>
      <header className="page-hero card helper-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{helper.className}</p>
          <h1>{t('skills.helperNav')}</h1>
          <p>{t('skills.helperStudentIntro')}</p>
        </div>
        {helper.open ? (
          <p className="helper-left" data-testid="helper-left">
            {t('skills.helperLeft', { left: helper.left, limit: helper.limit })}
          </p>
        ) : null}
      </header>
      <p className="notice helper-notice">{t('skills.helperStudentNotice')}</p>
      {helper.turns.length === 0 ? null : (
        <HelperChat
          locale={locale}
          turns={helper.turns}
          audience="student"
          timeZone={await teacherTimeZone()}
          label={t('skills.helperConversations')}
        />
      )}
      {helper.waiting ? <PrepRefresher /> : null}
      {!helper.open ? (
        <p className="card" role="status">
          {t('skills.helperClosed')}
        </p>
      ) : helper.topics.length === 0 ? (
        <p className="card">{t('skills.helperNoTopics')}</p>
      ) : helper.waiting ? null : helper.left === 0 ? (
        <p className="card" role="status">
          {t('skills.helperNoneLeft')}
        </p>
      ) : (
        <AskHelperForm locale={locale} token={token} topics={helper.topics} topic={topic} />
      )}
    </main>
  );
}
