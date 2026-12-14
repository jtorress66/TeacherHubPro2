import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { LiveSessionId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { TableScroll } from '../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; sessionId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** After a game: what students typed, grouped, most common first, without names. */
export default async function LiveTypedAnswersPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { sessionId } = await props.params;
  const { user } = await requireUser(locale);
  const typed = await getAppContainer().getLiveTypedAnswers.execute({
    actor: user,
    sessionId: sessionId as LiveSessionId,
  });
  if (!typed.ok) notFound();

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/live`}>{t('live.title')}</Link>
      </p>
      <h1>{t('live.typedTitle')}</h1>
      <p className="muted">{t('live.typedIntro')}</p>
      {typed.value.length === 0 ? <p>{t('live.typedNone')}</p> : null}
      {typed.value.map((group) => (
        <div key={group.question} className="stack">
          <h2>{group.prompt}</h2>
          <TableScroll>
            <table className="table" aria-label={group.prompt}>
              <thead>
                <tr>
                  <th scope="col">{t('live.typedAnswer')}</th>
                  <th scope="col">{t('live.typedHowMany')}</th>
                  <th scope="col">{t('live.accuracy')}</th>
                </tr>
              </thead>
              <tbody>
                {group.answers.map((answer) => (
                  <tr key={answer.text}>
                    <td>{answer.text}</td>
                    <td>{answer.count}</td>
                    <td>{answer.correct ? t('live.typedRight') : t('live.typedWrong')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
      ))}
    </section>
  );
}
