import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  businessTimeZone,
  netIncomeCents,
  type ArrivalChannel,
  type HealthSourceStatus,
  type HealthWeek,
} from '@thp/domain';
import type { BusinessHealthView } from '@thp/application';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import {
  addFixedCostAction,
  refreshHealthAction,
  removeFixedCostAction,
} from '../../../../_lib/health-actions.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

type Props = LocaleParams & {
  readonly searchParams: Promise<{ refresh?: string; costError?: string }>;
};

const money = (locale: Locale) => {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' });
  return (cents: number | null): string => (cents === null ? '—' : format.format(cents / 100));
};

const sourceKeys = ['income', 'claude', 'bunny'] as const;

function Connections(props: { readonly week: HealthWeek | undefined; readonly t: Translate }) {
  const { week, t } = props;
  if (week === undefined) return null;
  const statuses: readonly HealthSourceStatus[] = sourceKeys.map((key) => week.sources[key]);
  return (
    <article className="card stack" aria-labelledby="health-sources">
      <h2 id="health-sources">{t('health.sourcesTitle')}</h2>
      <ul data-testid="health-sources">
        {sourceKeys.map((key) => (
          <li key={key}>
            {t(`health.source_${key}`)}:{' '}
            <span className="badge">{t(`health.status_${week.sources[key]}`)}</span>
          </li>
        ))}
      </ul>
      {statuses.includes('sample') ? <p className="muted">{t('health.sampleNote')}</p> : null}
    </article>
  );
}

function Weeks(props: {
  readonly view: BusinessHealthView;
  readonly locale: Locale;
  readonly t: Translate;
}) {
  const { view, locale, t } = props;
  const usd = money(locale);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  if (view.weeks.length === 0) return <p className="muted">{t('health.noWeeks')}</p>;
  return (
    <TableScroll>
      <table className="roster" data-testid="health-weeks">
        <thead>
          <tr>
            <th scope="col">{t('health.colWeek')}</th>
            <th scope="col">{t('health.paid')}</th>
            <th scope="col">{t('health.fees')}</th>
            <th scope="col">{t('health.refunds')}</th>
            <th scope="col">{t('health.kept')}</th>
            <th scope="col">{t('health.claude')}</th>
            <th scope="col">{t('health.bunny')}</th>
            <th scope="col">{t('health.fixed')}</th>
            <th scope="col">{t('health.profit')}</th>
          </tr>
        </thead>
        <tbody>
          {view.weeks.map(({ week, profit }, index) => (
            <tr key={week.week}>
              <th scope="row">
                {index === 0
                  ? t('health.thisWeek')
                  : day.format(new Date(`${week.week}T00:00:00Z`))}
              </th>
              <td>{usd(week.income?.grossCents ?? null)}</td>
              <td>{usd(week.income?.feeCents ?? null)}</td>
              <td>{usd(week.income?.refundCents ?? null)}</td>
              <td>{usd(week.income === null ? null : netIncomeCents(week.income))}</td>
              <td>{usd(week.claudeCents)}</td>
              <td>{usd(week.bunnyCents)}</td>
              <td>{usd(view.fixedWeeklyCents)}</td>
              <td>
                <strong>{usd(profit.cents)}</strong>
                {profit.complete ? '' : ' *'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function Channels(props: { readonly view: BusinessHealthView; readonly t: Translate }) {
  const { view, t } = props;
  const countIn = (list: BusinessHealthView['customers'], channel: ArrivalChannel | null) =>
    list.find((c) => c.channel === channel)?.count ?? 0;
  const channels = [
    ...new Set(
      [...view.signupsLastFourWeeks, ...view.signupsThisWeek, ...view.customers].map(
        (c) => c.channel,
      ),
    ),
  ];
  if (channels.length === 0) return <p className="muted">{t('health.noSignups')}</p>;
  return (
    <TableScroll>
      <table className="roster" data-testid="health-channels">
        <thead>
          <tr>
            <th scope="col">{t('health.colChannel')}</th>
            <th scope="col">{t('health.colThisWeek')}</th>
            <th scope="col">{t('health.colFourWeeks')}</th>
            <th scope="col">{t('health.colCustomers')}</th>
          </tr>
        </thead>
        <tbody>
          {channels.map((channel) => (
            <tr key={channel ?? 'unknown'}>
              <th scope="row">
                {channel === null
                  ? t('health.channelUnknown')
                  : t(`marketing.leads.channel_${channel}`)}
              </th>
              <td>{countIn(view.signupsThisWeek, channel)}</td>
              <td>{countIn(view.signupsLastFourWeeks, channel)}</td>
              <td>{countIn(view.customers, channel)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function FixedCosts(props: {
  readonly view: BusinessHealthView;
  readonly locale: Locale;
  readonly t: Translate;
  readonly error: string | undefined;
}) {
  const { view, locale, t, error } = props;
  const usd = money(locale);
  return (
    <article className="card stack" id="fixed-costs" aria-labelledby="fixed-costs-heading">
      <h2 id="fixed-costs-heading">{t('health.fixedTitle')}</h2>
      <p className="muted">{t('health.fixedHint')}</p>
      {view.fixedCosts.length === 0 ? (
        <p className="muted">{t('health.fixedNone')}</p>
      ) : (
        <>
          <ul className="stack" data-testid="fixed-costs">
            {view.fixedCosts.map((cost) => (
              <li key={cost.id} className="inline-form">
                <span>
                  {cost.name}: {usd(cost.monthlyCents)}
                </span>{' '}
                <form action={removeFixedCostAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="id" value={cost.id} />
                  <button type="submit" className="button secondary">
                    {t('health.fixedRemove', { name: cost.name })}
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <p>{t('health.fixedWeekly', { amount: usd(view.fixedWeeklyCents) })}</p>
        </>
      )}
      <form action={addFixedCostAction} className="inline-form" aria-label={t('health.fixedAdd')}>
        <input type="hidden" name="locale" value={locale} />
        <label>
          {t('health.fixedName')} <input name="name" required maxLength={60} />
        </label>{' '}
        <label>
          {t('health.fixedAmount')} <input name="dollars" required inputMode="decimal" size={8} />
        </label>{' '}
        <button type="submit" className="button">
          {t('health.fixedAdd')}
        </button>
      </form>
      {error === undefined ? null : (
        <p role="alert" className="notice">
          {t(error === 'dollars' ? 'errors.invalid_format' : 'errors.required')}
        </p>
      )}
    </article>
  );
}

/**
 * Business health: week by week, what customers paid (Stripe), what the AI and the video
 * hosting cost (Anthropic, Bunny), the founder's fixed costs, and what was left; the monthly
 * recurring income; and where sign-ups and paying customers came from.
 */
export default async function HealthPage(props: Props) {
  const locale = await localeFrom(props);
  const search = await props.searchParams;
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const found = await getAppContainer().getBusinessHealth.execute({ actor: user });
  if (!found.ok) notFound();
  const view = found.value;
  const usd = money(locale);
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: businessTimeZone,
  });
  const costError = search.costError;

  return (
    <section className="stack">
      <h1>{t('health.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('health.intro')}</p>
      <form action={refreshHealthAction} className="inline-form">
        <input type="hidden" name="locale" value={locale} />
        <button type="submit" className="button secondary">
          {t('health.refresh')}
        </button>{' '}
        <span className="muted" data-testid="health-last-read">
          {view.lastRefreshedAt === null
            ? t('health.neverRefreshed')
            : t('health.lastRefreshed', { when: when.format(view.lastRefreshedAt) })}
        </span>
      </form>
      {search.refresh === 'started' ? <p role="status">{t('health.refreshStarted')}</p> : null}

      <article className="card stack" aria-labelledby="health-weeks-heading">
        <h2 id="health-weeks-heading">{t('health.weeksTitle')}</h2>
        <Weeks view={view} locale={locale} t={t} />
        {view.weeks.some((w) => !w.profit.complete) ? (
          <p className="muted">{t('health.profitIncomplete')}</p>
        ) : null}
      </article>
      <Connections week={view.weeks[0]?.week} t={t} />

      <article className="card stack" aria-labelledby="health-recurring">
        <h2 id="health-recurring">{t('health.recurringTitle')}</h2>
        <p data-testid="health-recurring">
          <strong>
            {t('health.recurring', {
              amount: usd(view.monthlyRecurringCents),
              count: view.payingSubscriptions,
            })}
          </strong>
        </p>
        <p className="muted">{t('health.recurringHint')}</p>
      </article>

      <article className="card stack" aria-labelledby="health-channels-heading">
        <h2 id="health-channels-heading">{t('health.channelsTitle')}</h2>
        <Channels view={view} t={t} />
      </article>

      <FixedCosts view={view} locale={locale} t={t} error={costError} />
    </section>
  );
}
