import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  almostPageOne,
  businessTimeZone,
  clickRate,
  percentChange,
  type SearchPerformance,
  type SearchRow,
  type SearchTotals,
} from '@thp/domain';
import type { SeoSourceView } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { SeoRefreshForm, SeoRefreshProgress } from '../../../../../components/seo-forms.tsx';
import { SiteAuditCard } from '../../../../../components/site-audit-card.tsx';
import { SnippetFixesCard } from '../../../../../components/snippet-fixes-card.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** Rows shown per table; the reports keep up to 50. */
const shownRows = 10;

const sourceNames = { google: 'Google', bing: 'Bing' } as const;

function format(locale: Locale) {
  const whole = new Intl.NumberFormat(locale);
  const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
    signDisplay: 'exceptZero',
  });
  return {
    whole: (n: number) => whole.format(n),
    position: (n: number | null) => (n === null ? '—' : decimal.format(n)),
    rate: (totals: SearchTotals) => percent.format(clickRate(totals)),
    change: (current: number, previous: number) => {
      const change = percentChange(current, previous);
      return change === null ? '—' : signed.format(change / 100);
    },
  };
}

function Totals(props: { readonly value: SearchPerformance; readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const f = format(props.locale);
  const { current, previous } = props.value;
  const rows = [
    {
      label: t('seo.clicks'),
      now: f.whole(current.clicks),
      before: f.whole(previous.clicks),
      change: f.change(current.clicks, previous.clicks),
    },
    {
      label: t('seo.impressions'),
      now: f.whole(current.impressions),
      before: f.whole(previous.impressions),
      change: f.change(current.impressions, previous.impressions),
    },
    {
      label: t('seo.clickRate'),
      now: f.rate(current),
      before: f.rate(previous),
      change: '',
    },
    {
      label: t('seo.position'),
      now: f.position(current.position),
      before: f.position(previous.position),
      change: '',
    },
  ];
  return (
    <TableScroll>
      <table className="roster">
        <thead>
          <tr>
            <th scope="col">{t('seo.metric')}</th>
            <th scope="col">{t('seo.last28')}</th>
            <th scope="col">{t('seo.previous28')}</th>
            <th scope="col">{t('seo.change')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{row.now}</td>
              <td>{row.before}</td>
              <td>{row.change}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function Rows(props: {
  readonly rows: readonly SearchRow[];
  readonly heading: string;
  readonly keyLabel: string;
  readonly locale: Locale;
}) {
  const t = createTranslator(props.locale);
  const f = format(props.locale);
  return (
    <section className="stack">
      <h3>{props.heading}</h3>
      {props.rows.length === 0 ? (
        <p className="muted">{t('seo.nothing')}</p>
      ) : (
        <TableScroll>
          <table className="roster" aria-label={props.heading}>
            <thead>
              <tr>
                <th scope="col">{props.keyLabel}</th>
                <th scope="col">{t('seo.clicks')}</th>
                <th scope="col">{t('seo.impressions')}</th>
                <th scope="col">{t('seo.position')}</th>
              </tr>
            </thead>
            <tbody>
              {props.rows.slice(0, shownRows).map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.key}</th>
                  <td>{f.whole(row.clicks)}</td>
                  <td>{f.whole(row.impressions)}</td>
                  <td>{f.position(row.position)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </section>
  );
}

function Source(props: { readonly view: SeoSourceView; readonly locale: Locale }) {
  const { view, locale } = props;
  const t = createTranslator(locale);
  const { report, windows } = view;
  const name = sourceNames[view.source];
  const id = `seo-${view.source}`;
  const notConnected =
    report !== null && !report.result.ok && report.result.error === 'not_connected';
  const collected = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: businessTimeZone,
  });
  return (
    <article className="card stack" aria-labelledby={id} data-testid={id}>
      <h2 id={id}>
        {name}
        {report?.sample === true ? <span className="badge">{` ${t('seo.sample')}`}</span> : null}
        {notConnected ? <span className="badge">{` ${t('seo.notConnected')}`}</span> : null}
      </h2>
      {report === null ? <p className="muted">{t('seo.never')}</p> : null}
      {report !== null && !report.result.ok ? (
        <p className={notConnected ? 'muted' : 'notice'}>{t(`seo.error_${report.result.error}`)}</p>
      ) : null}
      {report?.result.ok === true && windows !== null ? (
        <>
          {report.sample ? <p className="hint">{t('seo.sampleNote')}</p> : null}
          <p className="hint">
            {`${t('seo.period', { from: windows.current.from, to: windows.current.to })} · ${t('seo.collected', { time: collected.format(report.fetchedAt) })}`}
          </p>
          <Totals value={report.result.value} locale={locale} />
          {view.source === 'bing' ? <p className="hint">{t('seo.noPositions')}</p> : null}
          <Rows
            rows={report.result.value.queries}
            heading={t('seo.queries')}
            keyLabel={t('seo.search')}
            locale={locale}
          />
          <Rows
            rows={report.result.value.pages}
            heading={t('seo.pages')}
            keyLabel={t('seo.page')}
            locale={locale}
          />
          {view.source === 'bing' ? null : (
            <>
              <Rows
                rows={almostPageOne(report.result.value.queries, shownRows)}
                heading={t('seo.almost')}
                keyLabel={t('seo.search')}
                locale={locale}
              />
              <p className="hint">{t('seo.almostHint')}</p>
            </>
          )}
        </>
      ) : null}
    </article>
  );
}

/**
 * The SEO page: how the website does in Google and Bing search over the last 28 settled days,
 * next to the 28 days before, its top searches and pages, and the searches almost on page 1;
 * then the weekly site audit and the SEO agent's suggested fixes.
 */
export default async function SeoPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const app = getAppContainer();
  const [page, fixes] = await Promise.all([
    app.getSeoOverview.execute({ actor: user }),
    app.listSnippetFixes.execute({ actor: user }),
  ]);
  if (!page.ok || !fixes.ok) notFound();
  const { sources, refreshing, audit, auditing } = page.value;

  return (
    <section className="stack">
      <h1>{t('seo.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('seo.intro')}</p>
      {refreshing ? null : <SeoRefreshForm locale={locale} />}
      <SeoRefreshProgress locale={locale} refreshing={refreshing} />
      {sources.map((view) => (
        <Source key={view.source} view={view} locale={locale} />
      ))}
      <SiteAuditCard audit={audit} auditing={auditing} locale={locale} />
      <SnippetFixesCard fixes={fixes.value.fixes} drafting={fixes.value.drafting} locale={locale} />
    </section>
  );
}
