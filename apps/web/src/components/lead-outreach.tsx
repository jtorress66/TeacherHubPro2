import { canDraftOutreach, languages, type Lead, type OutreachLetter } from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import {
  dismissOutreachAction,
  requestOutreachAction,
  sendOutreachAction,
} from '../app/_lib/outreach-actions.ts';

/**
 * A lead's outreach letter on the Leads page: the button that asks the assistant for one, or the
 * letter to edit and send (or dismiss), or when it went out.
 */
export function LeadOutreach(props: {
  readonly lead: Lead;
  readonly letter: OutreachLetter | null;
  readonly locale: Locale;
  readonly when: Intl.DateTimeFormat;
}) {
  const { lead, letter, locale } = props;
  const t = createTranslator(locale);
  const id = `outreach-${lead.id}`;
  if (letter?.status === 'drafting') {
    return <p className="notice">{t('outreach.drafting')}</p>;
  }
  if (letter?.status === 'drafted' || letter?.status === 'failed') {
    return (
      <section className="stack" aria-label={t('outreach.letterFor', { name: lead.name })}>
        <p className={letter.status === 'failed' ? 'notice' : 'hint'}>
          {t(letter.status === 'failed' ? 'outreach.failed' : 'outreach.drafted')}
        </p>
        <form action={sendOutreachAction} className="stack">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="letterId" value={letter.id} />
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${id}-subject`}>{t('outreach.subject')}</label>
              <input id={`${id}-subject`} name="subject" defaultValue={letter.subject} />
            </div>
            <div className="field">
              <label htmlFor={`${id}-language`}>{t('outreach.language')}</label>
              <select id={`${id}-language`} name="language" defaultValue={letter.language}>
                {languages.map((language) => (
                  <option key={language} value={language}>
                    {localeInfo[language].nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor={`${id}-body`}>{t('outreach.letter')}</label>
            <textarea id={`${id}-body`} name="body" rows={9} defaultValue={letter.body} />
            <p className="hint">{t('outreach.hint')}</p>
          </div>
          <div className="button-row">
            <button type="submit" className="button">
              {t('outreach.send')}
            </button>
            <button type="submit" formAction={dismissOutreachAction} className="button secondary">
              {t('outreach.dismiss')}
            </button>
          </div>
        </form>
      </section>
    );
  }
  return (
    <div className="stack">
      {letter?.status === 'sent' && letter.closedAt !== null ? (
        <p className="hint">{t('outreach.sentOn', { date: props.when.format(letter.closedAt) })}</p>
      ) : null}
      {canDraftOutreach(lead) ? (
        <form action={requestOutreachAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="leadId" value={lead.id} />
          <button type="submit" className="button secondary">
            {t('outreach.draft')}
          </button>
        </form>
      ) : null}
    </div>
  );
}
