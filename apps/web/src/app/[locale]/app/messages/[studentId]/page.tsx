import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { StudentId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ReplyForm } from '../../../../../components/message-forms.tsx';
import { MessageThread } from '../../../../../components/message-thread.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; studentId: string }> };

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('familyMessages.title') };
}

/**
 * One family's conversation. Its class's teacher reads and replies (which marks the family's
 * messages read); whoever runs the school only reads.
 */
export default async function ConversationPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const { studentId } = await props.params;
  const app = getAppContainer();
  const found = await app.getFamilyConversation.execute({
    actor: user,
    studentId: studentId as StudentId,
  });
  if (!found.ok) notFound();
  const { student, className, messages, canReply, authorNames } = found.value;
  const name = `${student.firstName} ${student.lastName}`;

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/messages`}>{t('familyMessages.back')}</Link>
      </p>
      <h1>{t('familyMessages.conversationTitle', { name })}</h1>
      <p className="hint">{className}</p>
      <p className="muted">{t('familyMessages.oversight')}</p>
      <MessageThread
        messages={messages}
        locale={locale}
        label={t('familyMessages.conversationTitle', { name })}
        authorName={(m) =>
          m.from === 'family'
            ? t('familyMessages.from_family')
            : (authorNames[m.authorId ?? ''] ?? t('familyMessages.from_staff'))
        }
        isNew={(m) => m.from === 'family' && m.readAt === null}
      />
      {canReply ? (
        <section className="card stack" aria-labelledby="reply-heading">
          <h2 id="reply-heading">{t('familyMessages.reply')}</h2>
          <ReplyForm locale={locale} studentId={student.id} />
        </section>
      ) : (
        <p className="notice">{t('familyMessages.readOnly')}</p>
      )}
    </section>
  );
}
