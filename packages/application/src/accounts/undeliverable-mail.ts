import { isUndeliverableEmail, ok, type Result } from '@thp/domain';
import type { MailMessage, Mailer, MailerError } from '@thp/ports';

/**
 * Wraps the real mailer and drops mail to addresses that can never receive it, such as a sample
 * school's made-up teacher, so nothing is sent to the provider for them.
 */
export class SkipUndeliverableMail implements Mailer {
  constructor(private readonly mailer: Mailer) {}

  send(message: MailMessage): Promise<Result<{ readonly messageId: string }, MailerError>> {
    return isUndeliverableEmail(message.to)
      ? Promise.resolve(ok({ messageId: 'skipped' }))
      : this.mailer.send(message);
  }
}
