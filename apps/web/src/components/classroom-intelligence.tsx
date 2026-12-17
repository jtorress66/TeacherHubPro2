import Link from 'next/link';
import type { ClassIntelligence } from '@thp/application';
import type { TimeSaved } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { SkillBar, SkillBarLegend } from './skill-bar.tsx';
import { TimeSavedLine } from './time-saved.tsx';

/**
 * TeacherHubPro 2.0, on the Command Center: for each of the teacher's classes, the standards
 * needing attention first, as coloured bars, with a link to the class's groups.
 */
export function ClassroomIntelligence(props: {
  readonly locale: Locale;
  readonly classes: readonly ClassIntelligence[];
  readonly timeSaved: TimeSaved | null;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  return (
    <section
      id="classroom-intelligence"
      className="card stack intel-card"
      aria-labelledby="classroom-intelligence-heading"
    >
      <div className="intel-head">
        <div className="stack intel-title">
          <h2 id="classroom-intelligence-heading">{t('skills.intelligenceTitle')}</h2>
          <p className="hint">{t('skills.intelligenceIntro')}</p>
        </div>
        {props.timeSaved === null ? null : (
          <TimeSavedLine locale={locale} saved={props.timeSaved} />
        )}
      </div>
      <SkillBarLegend locale={locale} />
      {props.classes.map(({ cls, skills }) => (
        <section key={cls.id} className="stack intel-class" aria-label={cls.name}>
          <h3 className="intel-class-head">
            {cls.name}{' '}
            <Link className="pill-link" href={`/${locale}/app/classes/${cls.id}/skills`}>
              {t('skills.seeAll')}
            </Link>
          </h3>
          {skills.length === 0 ? (
            <p className="muted">{t('skills.classEmpty')}</p>
          ) : (
            <ul className="skill-list" aria-label={t('skills.attentionFor', { name: cls.name })}>
              {skills.map((skill) => (
                <li
                  key={skill.standard.code}
                  className="skill-standard"
                  data-testid="skill-summary"
                >
                  <span className="intel-skill-name">
                    <span className="standard-chip">{skill.standard.code}</span>
                    {skill.standard.description === null ? null : (
                      <span className="muted"> · {skill.standard.description}</span>
                    )}
                  </span>
                  <SkillBar locale={locale} skill={skill} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </section>
  );
}
