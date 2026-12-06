import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { languages, personalReplyReason, replySubject, type InboxMessage } from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { dismissInboxMessageAction, sendInboxReplyAction } from '../../../../_lib/inbox-actions.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly searchParams: Promise<{ notice?: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

const notices = ['sent', 'failed', 'emptyBody'] as const;

const flagKeys = {
  student: 'inbox.flagged',
  privacy: 'inbox.flagged_privacy',
  refund: 'inbox.flagged_refund',
} as const;

function Email(props: {
  readonly message: InboxMessage;
  readonly locale: Locale;
  readonly when: Intl.DateTimeFormat;
}) {
  const { message, locale } = props;
  const t = createTranslator(locale);
  const heading = `email-${message.id}`;
  const reason = personalReplyReason(`${message.subject}\n${message.body}`) ?? 'student';
  const note =
    message.status === 'flagged'
      ? t(flagKeys[reason])
      : message.status === 'waiting'
        ? t('inbox.waiting')
        : t('inbox.drafted');
  return (
    <li className="card stack" aria-labelledby={heading}>
      <h2 id={heading}>{message.subject === '' ? '—' : message.subject}</h2>
      <p className="hint">
        {t('inbox.from', { name: message.fromName, email: message.fromEmail })} ·{' '}
        <span className="chip">{t(`inbox.sender_${message.sender}`)}</span> ·{' '}
        {t('inbox.received', { date: props.when.format(message.receivedAt) })}
      </p>
      <details open>
        <summary>{t('inbox.theirEmail')}</summary>
        <p style={{ whiteSpace: 'pre-wrap' }}>{message.body}</p>
      </details>
      <p className={message.status === 'drafted' ? 'hint' : 'notice'}>{note}</p>
      <form action={sendInboxReplyAction} className="stack">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="messageId" value={message.id} />
        <div className="field-row">
          <div className="field">
            <label htmlFor={`${heading}-subject`}>{t('inbox.subject')}</label>
            <input
              id={`${heading}-subject`}
              name="subject"
              defaultValue={message.draft?.subject ?? replySubject(message.subject)}
            />
          </div>
          <div className="field">
            <label htmlFor={`${heading}-language`}>{t('inbox.language')}</label>
            <select
              id={`${heading}-language`}
              name="language"
              defaultValue={message.draft?.language ?? locale}
            >
              {languages.map((language) => (
                <option key={language} value={language}>
                  {localeInfo[language].nativeName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor={`${heading}-body`}>{t('inbox.reply')}</label>
          <textarea
            id={`${heading}-body`}
            name="body"
            rows={10}
            defaultValue={message.draft?.body ?? ''}
          />
          <p className="hint">{t('inbox.replyHint')}</p>
        </div>
        <div className="button-row">
          <button type="submit" className="button">
            {t('inbox.send')}
          </button>
          <button type="submit" formAction={dismissInboxMessageAction} className="button secondary">
            {t('inbox.dismiss')}
          </button>
        </div>
      </form>
    </li>
  );
}

/**
 * The founder's inbox, for super admins: emails from leads and customers with the assistant's
 * draft replies, each sent as edited or dismissed; and the ones answered lately.
 */
export default async function InboxPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { notice } = await props.searchParams;
  const { user } = await requireUser(locale, { needsAccess: false });
  const app = getAppContainer();
  const listed = await app.listInbox.execute({ actor: user });
  if (!listed.ok) notFound();
  const { open, closed } = listed.value;
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const shown = notices.find((n) => n === notice);

  return (
    <section className="stack">
      <h1>{t('inbox.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p>{t('inbox.intro')}</p>
      <p className="hint">{t('inbox.studentRule')}</p>
      {app.acceptInboundEmail === null ? <p className="notice">{t('inbox.notConnected')}</p> : null}
      {shown === undefined ? null : (
        <p
          role={shown === 'sent' ? 'status' : 'alert'}
          className={shown === 'sent' ? 'notice' : 'alert'}
        >
          {t(`inbox.${shown}`)}
        </p>
      )}
      {open.length === 0 ? (
        <p className="muted">{t('inbox.empty')}</p>
      ) : (
        <ul className="stack" style={{ listStyle: 'none', padding: 0 }}>
          {open.map((message) => (
            <Email key={message.id} message={message} locale={locale} when={when} />
          ))}
        </ul>
      )}
      {closed.length === 0 ? null : (
        <section className="stack" aria-labelledby="inbox-closed">
          <h2 id="inbox-closed">{t('inbox.closedTitle')}</h2>
          <ul>
            {closed.map((message) => (
              <li key={message.id}>
                <strong>{message.subject === '' ? '—' : message.subject}</strong> ·{' '}
                {message.fromName === '' ? message.fromEmail : message.fromName} ·{' '}
                {t(
                  message.status === 'replied' ? 'inbox.status_replied' : 'inbox.status_dismissed',
                  {
                    date: when.format(message.closedAt ?? message.receivedAt),
                  },
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
