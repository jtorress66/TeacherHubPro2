import { sourcesMonthlyAllowance, type GenerationId, type GenerationSources } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { requestSourcesAction } from '../app/_lib/sources-actions.ts';
import { SeoRefreshProgress } from './seo-forms.tsx';

/** The sources found for a piece of content: links, and what no trusted site confirmed. */
export function SourceList(props: { readonly record: GenerationSources; readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const { sources, unconfirmed } = props.record;
  return (
    <section className="stack generation-sources" aria-labelledby="sources-heading">
      <h2 id="sources-heading">{t('sources.title')}</h2>
      {sources.length === 0 ? (
        <p className="hint">{t('sources.none')}</p>
      ) : (
        <>
          <p className="hint no-print">{t('sources.intro')}</p>
          <ol>
            {sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.title}
                </a>{' '}
                <span className="hint">({source.site})</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {unconfirmed.length === 0 ? null : (
        <div className="notice no-print">
          <p>
            <strong>{t('sources.unconfirmedTitle')}</strong>
          </p>
          <ul>
            {unconfirmed.map((statement) => (
              <li key={statement}>{statement}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * Under a piece of AI Assistant content: it is ready to use; sources are optional. Shows the
 * button, the search in progress, or the sources found.
 */
export function GenerationSourcesCard(props: {
  readonly generationId: GenerationId;
  readonly record: GenerationSources | null;
  readonly left: number;
  readonly limitReached: boolean;
  readonly locale: Locale;
}) {
  const { record, locale } = props;
  const t = createTranslator(locale);
  if (record?.status === 'found' && record.sources.length > 0) {
    return <SourceList record={record} locale={locale} />;
  }
  if (record?.status === 'finding') {
    return <SeoRefreshProgress locale={locale} refreshing message={t('sources.finding')} />;
  }
  // A failed search, or one that found no trusted page, may be tried again.
  const tryAgain = record?.status === 'failed' || record?.status === 'found';
  return (
    <section className="card stack" aria-label={t('sources.add')}>
      <p>{t('sources.ready')}</p>
      {record?.status === 'failed' ? <p className="notice">{t('sources.failed')}</p> : null}
      {record?.status === 'found' ? <p className="notice">{t('sources.none')}</p> : null}
      {props.limitReached ? (
        <p role="alert" className="notice">
          {t('sources.limit', { total: sourcesMonthlyAllowance })}
        </p>
      ) : null}
      <form action={requestSourcesAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="generationId" value={props.generationId} />
        <button type="submit" className="button secondary">
          {tryAgain ? t('sources.tryAgain') : t('sources.add')}
        </button>
      </form>
      <p className="hint">
        {t('sources.hint', { left: props.left, total: sourcesMonthlyAllowance })}
      </p>
    </section>
  );
}
