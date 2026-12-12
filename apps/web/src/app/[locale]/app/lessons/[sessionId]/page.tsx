import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { LessonSessionId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { LessonHostScreen } from '../../../../../components/lessons/lesson-host-screen.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; sessionId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The teacher's live lesson screen: a fresh ticket each time the page opens connects it. */
export default async function LessonHostPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { sessionId } = await props.params;
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const host = await app.openLessonHost.execute({
    actor: user,
    sessionId: sessionId as LessonSessionId,
  });
  if (!host.ok) notFound();
  const { session } = host.value;
  const back =
    session.presentationId === null
      ? `/${locale}/app/presentations`
      : `/${locale}/app/presentations/${session.presentationId}#live-lessons`;

  return (
    <section className="stack">
      <p>
        <Link href={back}>← {t('presentations.back')}</Link>
      </p>
      <LessonHostScreen
        locale={locale}
        realtimeUrl={app.realtimeUrl}
        ticket={host.value.ticket}
        joinUrl={`${app.appUrl.replace(/^https?:\/\//u, '')}/${locale}/play`}
        resultsHref={`/${locale}/app/lessons/${session.id}/results`}
      />
    </section>
  );
}
