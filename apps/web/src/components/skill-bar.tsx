import { skillLevels, type ClassSkill, type SkillLevel } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** Reteach, practice, demonstrated, then not enough: the order the groups are read in. */
const barOrder: readonly SkillLevel[] = skillLevels;

/**
 * One standard across a class as a coloured bar: a segment per level, as wide as its share of
 * the students. Every count is also written beside it, so the colour is never read alone, and
 * each segment names its level and count when hovered.
 */
export function SkillBar(props: {
  readonly locale: Locale;
  readonly skill: Pick<ClassSkill, 'counts'>;
}) {
  const t = createTranslator(props.locale);
  const { counts } = props.skill;
  const shown = barOrder.filter((level) => counts[level] > 0);
  const label = (level: SkillLevel) =>
    t('skills.barCount', { count: counts[level], level: t(`skills.level_${level}`) });
  return (
    <div className="skill-bar-row">
      <div className="skill-bar" aria-hidden="true">
        {shown.map((level) => (
          <span
            key={level}
            className={`skill-bar-segment skill-${level}`}
            style={{ flexGrow: counts[level] }}
            title={label(level)}
          />
        ))}
      </div>
      <p className="skill-bar-counts">
        {shown.map((level, index) => (
          <span key={level}>
            {index === 0 ? null : ' · '}
            <span className={`skill-swatch skill-${level}`} aria-hidden="true" />
            {label(level)}
          </span>
        ))}
      </p>
    </div>
  );
}

/** What each colour means, once per card. */
export function SkillBarLegend(props: { readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  return (
    <ul className="skill-legend" aria-label={t('skills.legend')}>
      {barOrder.map((level) => (
        <li key={level}>
          <span className={`skill-swatch skill-${level}`} aria-hidden="true" />
          {t(`skills.group_${level}`)}
        </li>
      ))}
    </ul>
  );
}
