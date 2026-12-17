'use client';

import { useId, useState } from 'react';
import type { SkillLevel } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { growthChart } from '../server/growth-chart.ts';

export interface SkillTile {
  readonly code: string;
  readonly description: string | null;
  readonly level: SkillLevel;
  readonly percent: number | null;
  readonly questions: number;
  /** Oldest first. */
  readonly growth: readonly { readonly title: string; readonly percent: number }[];
}

const box = { width: 720, height: 170, pad: 22 };
/** Room to the right of the plot for the cut-off labels, clear of the points. */
const gutter = 52;

/**
 * TeacherHubPro 2.0: one tile per standard in the level colours, and the selected standard's
 * growth line: the student's percent on each confirmed assignment, with the 70% and 80% cut-offs.
 */
export function SkillMap(props: { readonly locale: Locale; readonly tiles: readonly SkillTile[] }) {
  const t = createTranslator(props.locale);
  const [selected, setSelected] = useState(props.tiles[0]?.code ?? null);
  const [hovered, setHovered] = useState<number | null>(null);
  const panelId = useId();
  const tile = props.tiles.find((candidate) => candidate.code === selected) ?? null;
  const chart = tile === null ? null : growthChart(tile.growth, box);
  const percent = (value: number) => t('skills.followUpPercent', { percent: value });

  return (
    <section className="card stack profile-card" aria-labelledby="skill-map-heading">
      <h2 id="skill-map-heading">{t('skills.profileMap')}</h2>
      {props.tiles.length === 0 ? (
        <p className="muted">{t('skills.profileMapEmpty')}</p>
      ) : (
        <>
          <p className="hint">{t('skills.profileMapHint')}</p>
          <ul className="skill-tiles" aria-label={t('skills.profileMap')}>
            {props.tiles.map((item) => (
              <li key={item.code}>
                <button
                  type="button"
                  className={`skill-tile skill-${item.level}`}
                  aria-pressed={item.code === selected}
                  aria-controls={panelId}
                  data-testid="skill-tile"
                  onClick={() => {
                    setSelected(item.code);
                    setHovered(null);
                  }}
                >
                  <span className="skill-tile-code">{item.code}</span>
                  <span className="skill-tile-percent">
                    {item.percent === null ? '—' : percent(item.percent)}
                  </span>
                  <span className="skill-tile-level">{t(`skills.level_${item.level}`)}</span>
                </button>
              </li>
            ))}
          </ul>
          {tile === null || chart === null ? null : (
            <div id={panelId} className="growth-panel stack" data-testid="growth-panel">
              <h3>{t('skills.profileGrowth', { code: tile.code })}</h3>
              {tile.description === null ? null : <p className="hint">{tile.description}</p>}
              <p className="muted">{t('skills.profileQuestions', { count: tile.questions })}</p>
              {tile.growth.length < 2 ? (
                <p className="muted">{t('skills.profileGrowthEmpty')}</p>
              ) : null}
              {tile.growth.length === 0 ? null : (
                <div className="growth-chart">
                  <svg
                    viewBox={`0 0 ${String(box.width + gutter)} ${String(box.height)}`}
                    role="group"
                    aria-label={t('skills.profileGrowth', { code: tile.code })}
                  >
                    {chart.cutoffs.map((cutoff) => (
                      <g key={cutoff.percent} className="growth-cutoff">
                        <line x1={box.pad} x2={box.width - box.pad} y1={cutoff.y} y2={cutoff.y} />
                        {/* 80% above its line, 70% below its own: the two never overlap. */}
                        <text
                          x={box.width + gutter - 2}
                          y={cutoff.percent === 80 ? cutoff.y - 2 : cutoff.y + 12}
                          textAnchor="end"
                        >
                          {percent(cutoff.percent)}
                        </text>
                      </g>
                    ))}
                    {chart.path === '' ? null : <path className="growth-line" d={chart.path} />}
                    {chart.points.map((point, index) => (
                      <g key={`${point.title}-${String(index)}`}>
                        {/* A hit target larger than the mark. */}
                        <circle
                          className="growth-hit"
                          cx={point.x}
                          cy={point.y}
                          r={16}
                          role="img"
                          tabIndex={0}
                          aria-label={t('skills.profileGrowthPoint', {
                            title: point.title,
                            percent: point.percent,
                          })}
                          onMouseEnter={() => {
                            setHovered(index);
                          }}
                          onMouseLeave={() => {
                            setHovered(null);
                          }}
                          onFocus={() => {
                            setHovered(index);
                          }}
                          onBlur={() => {
                            setHovered(null);
                          }}
                        />
                        <circle
                          className={`growth-point${hovered === index ? ' is-active' : ''}`}
                          cx={point.x}
                          cy={point.y}
                          r={5}
                        />
                        {/* Direct labels on the first and last results only. */}
                        {index === 0 || index === chart.points.length - 1 ? (
                          <text
                            className="growth-value"
                            x={point.x}
                            y={point.y - 12}
                            textAnchor={
                              chart.points.length === 1 ? 'middle' : index === 0 ? 'start' : 'end'
                            }
                            aria-hidden="true"
                          >
                            {percent(point.percent)}
                          </text>
                        ) : null}
                      </g>
                    ))}
                  </svg>
                  {hovered === null || chart.points[hovered] === undefined ? null : (
                    <p
                      className="growth-tooltip"
                      role="status"
                      style={{
                        left: `${String((chart.points[hovered].x / (box.width + gutter)) * 100)}%`,
                        top: `${String((chart.points[hovered].y / box.height) * 100)}%`,
                      }}
                    >
                      <strong>{percent(chart.points[hovered].percent)}</strong>{' '}
                      {chart.points[hovered].title}
                    </p>
                  )}
                </div>
              )}
              {tile.growth.length < 2 ? null : (
                <p className="hint">{t('skills.profileGrowthCutoffs')}</p>
              )}
              <ol
                className="growth-list"
                aria-label={t('skills.profileGrowth', { code: tile.code })}
              >
                {tile.growth.map((point, index) => (
                  <li key={`${point.title}-${String(index)}`}>
                    {t('skills.profileGrowthPoint', { title: point.title, percent: point.percent })}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </section>
  );
}
