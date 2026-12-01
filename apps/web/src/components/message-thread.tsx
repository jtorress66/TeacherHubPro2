import type { FamilyMessage } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** A conversation, oldest first: who wrote each message, when, and what, with its line breaks. */
export function MessageThread({
  messages,
  locale,
  label,
  authorName,
  isNew,
}: {
  readonly messages: readonly FamilyMessage[];
  readonly locale: Locale;
  readonly label: string;
  /** The staff member's name for a reply; the family's messages say "Family". */
  readonly authorName: (message: FamilyMessage) => string;
  readonly isNew: (message: FamilyMessage) => boolean;
}) {
  const t = createTranslator(locale);
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <ol className="list message-thread" aria-label={label}>
      {messages.map((message) => (
        <li key={message.id} data-testid="message" className={`message from-${message.from}`}>
          <p className="hint">
            <strong>{authorName(message)}</strong> · {when.format(message.sentAt)}
            {isNew(message) ? (
              <>
                {' '}
                <span className="badge priority-high">{t('familyMessages.newBadge')}</span>
              </>
            ) : null}
          </p>
          <p className="announcement-body">{message.body}</p>
        </li>
      ))}
    </ol>
  );
}
