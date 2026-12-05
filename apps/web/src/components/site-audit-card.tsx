import { businessTimeZone, type SiteAudit } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { SeoRefreshProgress, SiteAuditForm } from './seo-forms.tsx';
import { TableScroll } from './table-scroll.tsx';

/** Addresses listed per problem; the rest are counted. */
const shownUrls = 20;

function Problems(props: { readonly audit: SiteAudit; readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const { pages, fetchedAt } = props.audit;
  if (!pages.ok) return <p className="notice">{t('seo.audit.sitemapFailed')}</p>;
  const when = new Intl.DateTimeFormat(props.locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: businessTimeZone,
  }).format(fetchedAt);
  const count = new Intl.NumberFormat(props.locale);
  return (
    <section className="stack" aria-labelledby="audit-problems">
      <p className="hint">
        {t('seo.audit.checked', { time: when, count: count.format(pages.value.checked) })}
      </p>
      <h3 id="audit-problems">{t('seo.audit.problems')}</h3>
      {pages.value.issues.length === 0 ? (
        <p className="muted">{t('seo.audit.none')}</p>
      ) : (
        <ul className="list" aria-label={t('seo.audit.problems')}>
          {pages.value.issues.map(({ issue, urls }) => (
            <li key={issue}>
              <details>
                <summary>
                  <strong>{t(`seo.issues.${issue}`)}</strong>
                  {` · ${t('seo.audit.pageCount', { count: count.format(urls.length) })}`}
                </summary>
                <div className="stack">
                  <p className="hint">{t(`seo.fixes.${issue}`)}</p>
                  <ul>
                    {urls.slice(0, shownUrls).map((url) => (
                      <li key={url}>
                        <a href={url} target="_blank" rel="noreferrer">
                          {url}
                        </a>
                      </li>
                    ))}
                  </ul>
                  {urls.length > shownUrls ? (
                    <p className="hint">
                      {t('seo.audit.more', { count: count.format(urls.length - shownUrls) })}
                    </p>
                  ) : null}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Speed(props: { readonly audit: SiteAudit; readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const { speed } = props.audit;
  const seconds = new Intl.NumberFormat(props.locale, { maximumFractionDigits: 1 });
  const shift = new Intl.NumberFormat(props.locale, { maximumFractionDigits: 3 });
  return (
    <section className="stack" aria-labelledby="audit-speed">
      <h3 id="audit-speed">{t('seo.audit.speedTitle')}</h3>
      {!speed.ok ? (
        <p className={speed.error === 'not_connected' ? 'muted' : 'notice'}>
          {t(`seo.audit.speedError_${speed.error}`)}
        </p>
      ) : (
        <>
          <TableScroll>
            <table className="roster" aria-label={t('seo.audit.speedTitle')}>
              <thead>
                <tr>
                  <th scope="col">{t('seo.page')}</th>
                  <th scope="col">{t('seo.audit.performance')}</th>
                  <th scope="col">{t('seo.audit.seoScore')}</th>
                  <th scope="col">{t('seo.audit.lcp')}</th>
                  <th scope="col">{t('seo.audit.cls')}</th>
                </tr>
              </thead>
              <tbody>
                {speed.value.map(({ url, scores }) => (
                  <tr key={url}>
                    <th scope="row">{url}</th>
                    {scores === null ? (
                      <td colSpan={4}>{t('seo.audit.notChecked')}</td>
                    ) : (
                      <>
                        <td>{scores.performance}</td>
                        <td>{scores.seo}</td>
                        <td>
                          {t('seo.audit.seconds', { seconds: seconds.format(scores.lcpMs / 1000) })}
                        </td>
                        <td>{shift.format(scores.cls)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <p className="hint">{t('seo.audit.speedHint')}</p>
        </>
      )}
    </section>
  );
}

/**
 * The weekly site audit on the SEO page: what to fix on each page in the sitemap, and how fast
 * the main pages load on a phone, with the Run audit now button.
 */
export function SiteAuditCard(props: {
  readonly audit: SiteAudit | null;
  readonly auditing: boolean;
  readonly locale: Locale;
}) {
  const { audit, auditing, locale } = props;
  const t = createTranslator(locale);
  return (
    <article className="card stack" aria-labelledby="site-audit" data-testid="site-audit">
      <h2 id="site-audit">
        {t('seo.audit.title')}
        {audit?.sample === true ? <span className="badge">{` ${t('seo.sample')}`}</span> : null}
      </h2>
      <p className="muted">{t('seo.audit.intro')}</p>
      {auditing ? null : <SiteAuditForm locale={locale} />}
      <SeoRefreshProgress locale={locale} refreshing={auditing} message={t('seo.audit.running')} />
      {audit === null ? (
        <p className="muted">{t('seo.audit.never')}</p>
      ) : (
        <>
          {audit.sample ? <p className="hint">{t('seo.audit.sampleNote')}</p> : null}
          <Problems audit={audit} locale={locale} />
          <Speed audit={audit} locale={locale} />
        </>
      )}
    </article>
  );
}
