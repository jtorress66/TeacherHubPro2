import type { ConsentOverviewRow } from '@thp/application';
import type { ConsentCounts } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

function Counts(props: { readonly locale: Locale; readonly counts: ConsentCounts }) {
  const t = createTranslator(props.locale);
  return (
    <span className="privacy-counts">
      <span className="privacy-count is-approved">
        {t('skills.privacyConsentApproved', { count: props.counts.approved })}
      </span>
      <span className="privacy-count is-declined">
        {t('skills.privacyConsentDeclined', { count: props.counts.declined })}
      </span>
      <span className="privacy-count is-waiting">
        {t('skills.privacyConsentWaiting', { count: props.counts.waiting })}
      </span>
    </span>
  );
}

/** One consent request in the privacy center: counts for the whole request, then per class. */
export function ConsentOverviewCard(props: {
  readonly locale: Locale;
  readonly row: ConsentOverviewRow;
  readonly canOpen: boolean;
  readonly due: string | null;
}) {
  const t = createTranslator(props.locale);
  const { request, counts, classes } = props.row;
  const headingId = `consent-${request.id}`;
  return (
    <li className="privacy-consent" data-testid="consent-overview">
      <div className="growth-entry-head">
        <h3 id={headingId}>{request.title}</h3>
        <span className="growth-kind">
          {request.classId === null
            ? t('skills.privacyConsentWhole')
            : (classes[0]?.className ?? '')}
        </span>
      </div>
      {props.due === null ? null : (
        <p className="muted small">{t('skills.privacyConsentDue', { date: props.due })}</p>
      )}
      <Counts locale={props.locale} counts={counts} />
      {request.classId === null && classes.length > 0 ? (
        <ul className="privacy-consent-classes">
          {classes.map((cls) => (
            <li key={cls.classId}>
              <span className="privacy-class-name">{cls.className}</span>
              <Counts locale={props.locale} counts={cls.counts} />
            </li>
          ))}
        </ul>
      ) : null}
      {props.canOpen ? (
        <p>
          <a href={`/${props.locale}/app/consent/${request.id}`}>
            {t('skills.privacyConsentOpen')}
          </a>
        </p>
      ) : null}
    </li>
  );
}
