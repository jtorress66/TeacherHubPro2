import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  leadScores,
  leadSources,
  leadStatuses,
  quoteIsWaiting,
  type Arrival,
  type LeadScore,
  type LeadSource,
  type Lead,
  type LeadStatus,
} from '@thp/domain';
import { createTranslator, type Translate } from '@thp/i18n';
import { LeadOutreach } from '../../../../../components/lead-outreach.tsx';
import { SeoRefreshProgress } from '../../../../../components/seo-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import {
  setFollowUpSwitchAction,
  updateLeadStatusAction,
} from '../../../../_lib/marketing-actions.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<{
    q?: string;
    score?: string;
    source?: string;
    status?: string;
    notice?: string;
  }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const notices = ['sent', 'failed', 'emptyBody', 'overBudget'] as const;

const pick = <T extends string>(list: readonly T[], value: string | undefined) =>
  value !== undefined && (list as readonly string[]).includes(value) ? (value as T) : undefined;

/**
 * Leads from the website chat, the contact form and new accounts, for super admins: the
 * automatic emails' switch, stats, search and status.
 */
/** "Found us through: LinkedIn · campaign "launch" · first page /en/pricing". */
function arrivalLine(arrival: Arrival, t: Translate): string {
  const channel = t(`marketing.leads.channel_${arrival.channel}`);
  return [
    t('marketing.leads.foundVia', {
      channel: arrival.site === null ? channel : `${channel} (${arrival.site})`,
    }),
    arrival.campaign === null
      ? null
      : t('marketing.leads.arrivalCampaign', { name: arrival.campaign }),
    t('marketing.leads.arrivalPage', { page: arrival.landing }),
  ]
    .filter((part) => part !== null)
    .join(' · ');
}

export default async function LeadsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const search = await props.searchParams;
  const { user } = await requireUser(locale, { needsAccess: false });
  const score = pick<LeadScore>(leadScores, search.score);
  const source = pick<LeadSource>(leadSources, search.source);
  const status = pick<LeadStatus>(leadStatuses, search.status);
  const app = getAppContainer();
  const followUpsOn = await app.getFollowUpSwitch.execute({ actor: user });
  const listed = await app.listLeads.execute({
    actor: user,
    query: {
      ...(search.q === undefined || search.q === '' ? {} : { text: search.q }),
      ...(score === undefined ? {} : { score }),
      ...(source === undefined ? {} : { source }),
      ...(status === undefined ? {} : { status }),
    },
  });
  if (!listed.ok || !followUpsOn.ok) notFound();
  const { leads, counts } = listed.value;
  const outreach = await app.listLeadOutreach.execute({
    actor: user,
    leadIds: leads.map((lead) => lead.id),
  });
  const letters = outreach.ok ? outreach.value : [];
  const letterOf = (lead: Lead) => letters.find((letter) => letter.leadId === lead.id) ?? null;
  const now = new Date();
  const waiting = leads.filter((lead) => quoteIsWaiting(lead, now)).length;
  const notice = notices.find((n) => n === search.notice);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section className="stack">
      <h1>{t('marketing.leads.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p>{t('marketing.leads.intro')}</p>
      {waiting === 0 ? null : (
        <p className="notice">{t('outreach.waitingCount', { count: waiting })}</p>
      )}
      {notice === undefined ? null : (
        <p
          role={notice === 'sent' ? 'status' : 'alert'}
          className={notice === 'sent' ? 'notice' : 'alert'}
        >
          {t(`outreach.notice_${notice}`)}
        </p>
      )}
      <SeoRefreshProgress
        locale={locale}
        refreshing={letters.some((letter) => letter.status === 'drafting')}
        message={t('outreach.drafting')}
      />
      <section className="card stack" aria-labelledby="follow-ups-heading">
        <h2 id="follow-ups-heading">
          {t('followUps.switchTitle')}:{' '}
          {followUpsOn.value ? t('followUps.switchOn') : t('followUps.switchOff')}
        </h2>
        <p className="hint">{t('followUps.switchIntro')}</p>
        <form action={setFollowUpSwitchAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="on" value={followUpsOn.value ? 'false' : 'true'} />
          <button type="submit" className={followUpsOn.value ? 'button secondary' : 'button'}>
            {followUpsOn.value ? t('followUps.turnOff') : t('followUps.turnOn')}
          </button>
        </form>
      </section>
      <dl className="stats" aria-label={t('marketing.leads.score')}>
        {leadScores.map((s) => (
          <div key={s}>
            <dt>{t(`marketing.leads.score_${s}`)}</dt>
            <dd>{counts[s]}</dd>
          </div>
        ))}
      </dl>
      <form
        method="get"
        className="field-row"
        role="search"
        aria-label={t('marketing.leads.search')}
      >
        <div className="field">
          <label htmlFor="lead-search">{t('marketing.leads.search')}</label>
          <input id="lead-search" name="q" type="search" defaultValue={search.q ?? ''} />
        </div>
        {(
          [
            ['score', leadScores, score],
            ['source', leadSources, source],
            ['status', leadStatuses, status],
          ] as const
        ).map(([name, list, chosen]) => (
          <div className="field" key={name}>
            <label htmlFor={`lead-${name}`}>{t(`marketing.leads.${name}`)}</label>
            <select id={`lead-${name}`} name={name} defaultValue={chosen ?? ''}>
              <option value="">{t('marketing.leads.all')}</option>
              {list.map((value) => (
                <option key={value} value={value}>
                  {t(`marketing.leads.${name}_${value}` as `marketing.leads.score_high`)}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="field">
          <button type="submit" className="button">
            {t('marketing.leads.filter')}
          </button>
        </div>
      </form>
      {leads.length === 0 ? (
        <p className="muted">{t('marketing.leads.empty')}</p>
      ) : (
        <ul className="list" aria-label={t('marketing.leads.title')}>
          {leads.map((lead) => (
            <li key={lead.id} className="card stack">
              <p>
                <strong>{lead.name}</strong> · {lead.email}
                {lead.organization === null ? '' : ` · ${lead.organization}`}
                {lead.phone === null ? '' : ` · ${lead.phone}`}
              </p>
              <p className="hint">
                <span className={`badge priority-${lead.score}`}>
                  {t(`marketing.leads.score_${lead.score}`)}
                </span>{' '}
                {quoteIsWaiting(lead, now) ? (
                  <>
                    <span className="chip">{t('outreach.waiting')}</span>{' '}
                  </>
                ) : null}
                {t(`marketing.leads.source_${lead.source}`)} · {lead.role} · {lead.interest} ·{' '}
                {t('marketing.leads.received')} {day.format(lead.createdAt)}
              </p>
              <p className="hint" data-testid="lead-arrival">
                {lead.arrival === null
                  ? t('marketing.leads.foundUnknown')
                  : arrivalLine(lead.arrival, t)}
              </p>
              {lead.message === null ? null : <p>{lead.message}</p>}
              <form action={updateLeadStatusAction} className="inline-form">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="leadId" value={lead.id} />
                <label className="visually-hidden" htmlFor={`status-${lead.id}`}>
                  {t('marketing.leads.statusFor', { name: lead.name })}
                </label>
                <select id={`status-${lead.id}`} name="status" defaultValue={lead.status}>
                  {leadStatuses.map((value) => (
                    <option key={value} value={value}>
                      {t(`marketing.leads.status_${value}`)}
                    </option>
                  ))}
                </select>{' '}
                <button type="submit" className="button secondary">
                  {t('marketing.leads.saveStatus')}
                </button>
              </form>
              <LeadOutreach lead={lead} letter={letterOf(lead)} locale={locale} when={day} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
