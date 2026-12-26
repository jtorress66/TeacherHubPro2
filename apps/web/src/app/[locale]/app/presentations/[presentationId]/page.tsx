import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { activitySlideCount, type PresentationId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { PresentationClassroomForm } from '../../../../../components/assistant-forms.tsx';
import { OpenInCanvaForm } from '../../../../../components/canva-forms.tsx';
import { SaveToOneDriveForm } from '../../../../../components/microsoft-forms.tsx';
import { Fold } from '../../../../../components/fold.tsx';
import { PresentationStandards } from '../../../../../components/presentation-standards.tsx';
import { SlideEditor } from '../../../../../components/slide-editor.tsx';
import { PresentLiveForm } from '../../../../../components/lessons/present-live-form.tsx';
import { CreateClassStep } from '../../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { joinAddress } from '../../../../../server/join-address.ts';
import { presentationStandardsOptions } from '../../../../../server/plan-standards-options.ts';
import { deletePresentationAction } from '../../../../_lib/assistant-actions.ts';
import { deleteLessonAction } from '../../../../_lib/lesson-actions.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';
import { TrialAiNotice } from '../../../../../components/trial-ai-notice.tsx';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; presentationId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The slide editor for the teacher's own presentation; anyone else gets a 404. */
export default async function PresentationPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { presentationId } = await props.params;
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const found = await app.getPresentation.execute({
    actor: user,
    presentationId: presentationId as PresentationId,
  });
  if (!found.ok) notFound();
  const presentation = found.value;
  const base = `/${locale}/app/presentations`;
  const courses = await app.listClassroomCourses.execute({ actor: user });
  const connect = `/api/classroom/connect?locale=${locale}`;
  const classes = await app.listClasses.execute({ actor: user });
  const lessons = await app.listLessonSessions.execute({
    actor: user,
    presentationId: presentation.id,
  });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const lessonsBase = `/${locale}/app/lessons`;
  const joinUrl = joinAddress(app.appUrl);
  const questions = activitySlideCount(presentation.slides);
  const { standards } = presentation;

  return (
    <section className="stack">
      <p>
        <Link href={base}>← {t('presentations.back')}</Link>
      </p>
      <h1>{presentation.name}</h1>
      <TrialAiNotice locale={locale} />
      <div className="button-row">
        <Link className="button" href={`${base}/${presentation.id}/present`}>
          {t('presentations.present')}
        </Link>
        <Link className="button secondary" href={`${base}/${presentation.id}/print`}>
          {t('presentations.print')}
        </Link>
        <a className="button secondary" href={`${base}/${presentation.id}/pptx`} download>
          {t('canva.downloadPptx')}
        </a>
        <form action={deletePresentationAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="presentationId" value={presentation.id} />
          <button type="submit" className="button secondary">
            {t('presentations.delete')}
          </button>
        </form>
      </div>
      <section id="live-lessons" className="card stack" aria-labelledby="live-lessons-heading">
        <h2 id="live-lessons-heading">{t('lessons.presentLive')}</h2>
        <p>{t('lessons.intro')}</p>
        <h3>{t('lessons.howTitle')}</h3>
        <ol className="lesson-steps">
          <li>{t('lessons.step1')}</li>
          <li>{t('lessons.step2', { url: joinUrl })}</li>
          <li>{t('lessons.step3')}</li>
        </ol>
        {questions === 0 ? (
          <div className="notice stack">
            <p>{t('lessons.noQuestions')}</p>
            <p>
              <a className="button secondary" href="#slide-editor">
                {t('lessons.addQuestion')}
              </a>
            </p>
          </div>
        ) : (
          <p>
            <span className="badge">{t('lessons.questionCount', { count: questions })}</span>
          </p>
        )}
        {classes.length === 0 ? (
          <CreateClassStep locale={locale} text={t('lessons.needClass')} />
        ) : (
          <PresentLiveForm
            locale={locale}
            presentationId={presentation.id}
            classes={classes.map((c) => ({ id: c.id, name: c.name }))}
          />
        )}
        {lessons.ok && lessons.value.length > 0 ? (
          <>
            <h3>{t('lessons.past')}</h3>
            <ul className="lesson-list">
              {lessons.value.map((lesson) => (
                <li key={lesson.id} className="button-row">
                  <span>
                    {day.format(lesson.createdAt)} · {t(`lessons.status_${lesson.status}`)}
                  </span>
                  {lesson.status === 'ended' ? null : (
                    <Link className="button secondary" href={`${lessonsBase}/${lesson.id}`}>
                      {t('lessons.open')}
                    </Link>
                  )}
                  <Link className="button secondary" href={`${lessonsBase}/${lesson.id}/results`}>
                    {t('lessons.seeResults')}
                  </Link>
                  <form action={deleteLessonAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="sessionId" value={lesson.id} />
                    <input type="hidden" name="presentationId" value={presentation.id} />
                    <button type="submit" className="button secondary">
                      {t('lessons.delete')}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      {school.preview ? (
        <Fold
          id="standards"
          title={
            standards.length === 0
              ? t('presentations.standardsNone')
              : t('presentations.standardsCount', { count: standards.length })
          }
        >
          {classes.length === 0 ? (
            <CreateClassStep locale={locale} text={t('presentations.standardsNoClass')} />
          ) : (
            <PresentationStandards
              locale={locale}
              presentationId={presentation.id}
              classes={classes.map((c) => ({ id: c.id, name: c.name }))}
              classIds={presentation.classIds}
              standards={standards}
              options={presentationStandardsOptions({
                presentation,
                classes,
                schoolList: school.standardsList,
                book: await app.getStandardsBook.execute({ actor: user }),
              })}
            />
          )}
        </Fold>
      ) : null}
      <SlideEditor
        locale={locale}
        presentation={presentation}
        language={presentation.language ?? user.language}
      />
      <section id="classroom" className="card stack" aria-labelledby="slides-classroom-heading">
        <h2 id="slides-classroom-heading">{t('presentations.classroomTitle')}</h2>
        <p>{t('presentations.classroomIntro')}</p>
        {!courses.ok ? (
          <div className="stack">
            <p className="muted">{t('google.connectFirst')}</p>
            <p>
              <a className="button" href={connect}>
                {t('google.connect')}
              </a>
            </p>
          </div>
        ) : courses.value.length === 0 ? (
          <div className="stack">
            <p className="notice" role="status">
              {t('google.noCourses')}
            </p>
            <p>
              <a className="button secondary" href={connect}>
                {t('google.switchAccount')}
              </a>
            </p>
          </div>
        ) : (
          <PresentationClassroomForm
            locale={locale}
            presentationId={presentation.id}
            name={presentation.name}
            courses={courses.value.map((course) => ({ id: course.id, name: course.name }))}
          />
        )}
      </section>
      {app.canva === null ? null : (
        <section className="card stack" aria-labelledby="slides-canva-heading">
          <h2 id="slides-canva-heading">{t('canva.title')}</h2>
          <OpenInCanvaForm locale={locale} kind="presentation" id={presentation.id} />
        </section>
      )}
      {app.microsoft === null ? null : (
        <section className="card stack" aria-labelledby="slides-onedrive-heading">
          <h2 id="slides-onedrive-heading">{t('microsoft.title')}</h2>
          <SaveToOneDriveForm locale={locale} kind="presentation" id={presentation.id} />
        </section>
      )}
    </section>
  );
}
