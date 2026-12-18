import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { LiveRefresher } from '../../../../../../components/live-refresher.tsx';
import { HelperChat } from '../../../../../../components/study-helper-chat.tsx';
import {
  HelperSettingsForm,
  StudentHelperSwitch,
} from '../../../../../../components/study-helper-forms.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * TeacherHubPro 2.0: the class's study helper. The teacher turns it on, sets the daily limit,
 * turns it off for a student, and reads every conversation, flagged ones first.
 */
export default async function ClassStudyHelperPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const found = await getAppContainer().getClassStudyHelper.execute({
    actor: user,
    classId: classId as ClassId,
  });
  if (!found.ok) notFound();
  const { cls, settings, students } = found.value;
  const timeZone = await teacherTimeZone();

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${cls.id}`}>{t('skills.helperBackToClass')}</Link>
      </p>
      <header className="page-hero card helper-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.helperEyebrow')}</p>
          <h1>{t('skills.helperNav')}</h1>
          <p className="muted">{cls.name}</p>
          <p>{t('skills.helperIntro')}</p>
        </div>
        <p
          className={`family-status ${settings.enabled ? 'is-shared' : ''}`}
          data-testid="helper-status"
        >
          {settings.enabled ? t('skills.helperStatusOn') : t('skills.helperStatusOff')}
        </p>
      </header>
      {settings.enabled ? <LiveRefresher /> : null}
      {query.done === 'saved' ? (
        <p className="notice" role="status">
          {t('skills.helperSaved')}
        </p>
      ) : null}
      <div className="helper-layout">
        <div className="stack">
          <HelperSettingsForm
            locale={locale}
            classId={cls.id}
            enabled={settings.enabled}
            dailyLimit={settings.dailyLimit}
          />
          <p className="hint ai-hint">{t('skills.helperPrivacy')}</p>
        </div>
        <section className="stack" aria-labelledby="helper-conversations">
          <h2 id="helper-conversations">{t('skills.helperConversations')}</h2>
          {students.map((row) => (
            <details
              key={row.studentId}
              id={`student-${row.studentId}`}
              className={`card helper-student ${row.flag === null ? '' : `is-flagged flag-${row.flag}`}`}
              data-testid="helper-student"
              open={row.flag === 'concern'}
            >
              <summary>
                <span className="helper-student-name">{row.name}</span>
                <span className="muted small">
                  {t('skills.helperQuestionCount', { count: row.turns.length })}
                </span>
                {row.flag === null ? null : (
                  <span className={`helper-flag flag-${row.flag}`} data-testid="helper-flag">
                    {t(`skills.helperFlag_${row.flag}`)}
                  </span>
                )}
                {row.on ? null : (
                  <span className="helper-flag is-off">{t('skills.helperStudentOff')}</span>
                )}
              </summary>
              <div className="stack">
                {row.turns.length === 0 ? (
                  <p className="hint">{t('skills.helperNoQuestions')}</p>
                ) : (
                  <HelperChat
                    locale={locale}
                    turns={row.turns}
                    audience="teacher"
                    timeZone={timeZone}
                    label={`${t('skills.helperConversations')}: ${row.name}`}
                    studentName={row.name}
                  />
                )}
                <StudentHelperSwitch
                  locale={locale}
                  classId={cls.id}
                  studentId={row.studentId}
                  name={row.name}
                  on={row.on}
                />
              </div>
            </details>
          ))}
        </section>
      </div>
    </section>
  );
}
