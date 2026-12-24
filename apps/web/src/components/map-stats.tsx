import type { MapSummary } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

export const mapStages = ['planned', 'taught', 'tested', 'learned'] as const;
export type MapStage = (typeof mapStages)[number];

/** How far a map is: one tile for each stage, with its count and a bar. */
export function MapStats(props: { readonly locale: Locale; readonly summary: MapSummary }) {
  const t = createTranslator(props.locale);
  const { summary } = props;
  return (
    <dl className="profile-stats" aria-label={t('standards.mapTitle')}>
      {mapStages.map((stage) => (
        <div
          key={stage}
          className={`profile-stat map-stat map-${stage}`}
          data-testid={`map-${stage}`}
        >
          <dt>{t(`standards.mapStage_${stage}`)}</dt>
          <dd>{t('standards.mapOf', { count: summary[stage], total: summary.standards })}</dd>
          <dd className="map-bar" aria-hidden="true">
            <span
              style={{
                width: `${String((summary[stage] / Math.max(summary.standards, 1)) * 100)}%`,
              }}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
