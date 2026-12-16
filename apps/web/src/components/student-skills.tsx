import Link from 'next/link';
import { recentSkillQuestions, type SkillLevel, type StudentSkill } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { formatPercent } from '../server/gradebook-display.ts';
import { standardSourceName } from '../server/standard-source.ts';
import { TableScroll } from './table-scroll.tsx';

/** The coverage report's colours: the same cut-offs, the same meaning. */
const levelClass: Record<SkillLevel, string> = {
  demonstrated: 'coverage coverage-on_track',
  practice: 'coverage coverage-watch',
  reteach: 'coverage coverage-reteach',
  not_enough: 'coverage',
};

/**
 * TeacherHubPro 2.0: the student's level on each standard, from teacher-confirmed grades only,
 * with the graded work behind it and their game practice beside it.
 */
export function StudentSkills(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly skills: readonly StudentSkill[];
}) {
  const { locale, skills } = props;
  const t = createTranslator(locale);
  return (
    <section id="skills" className="card stack" aria-labelledby="skills-heading">
      <h2 id="skills-heading">{t('skills.heading')}</h2>
      <p className="hint">{t('skills.intro', { count: recentSkillQuestions })}</p>
      {skills.length === 0 ? (
        <p className="muted">{t('skills.empty')}</p>
      ) : (
        <TableScroll>
          <table className="roster" aria-label={t('skills.heading')}>
            <thead>
              <tr>
                <th scope="col">{t('skills.standard')}</th>
                <th scope="col">{t('skills.level')}</th>
                <th scope="col">{t('skills.evidence')}</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((skill) => (
                <tr key={skill.standard.code} data-testid="skill-row">
                  <th scope="row">
                    <span className="standard-code">{skill.standard.code}</span>
                    <span className="muted"> · {standardSourceName(locale, skill.standard)}</span>
                    {skill.standard.description === null ? null : (
                      <span className="hint standard-description">
                        {skill.standard.description}
                      </span>
                    )}
                  </th>
                  <td>
                    <span className={levelClass[skill.level]}>
                      {t(`skills.level_${skill.level}`)}
                    </span>
                    {skill.percent === null ? null : ` ${formatPercent(skill.percent, locale)}`}
                  </td>
                  <td>
                    {skill.questions === 0 ? (
                      <span className="muted">{t('skills.noGraded')}</span>
                    ) : (
                      <>
                        {t('skills.graded', {
                          questions: skill.questions,
                          assignments: skill.assignments.length,
                        })}
                        <ul>
                          {skill.assignments.map((a) => (
                            <li key={a.id}>
                              <Link
                                href={`/${locale}/app/classes/${props.classId}/assignments/${a.id}`}
                              >
                                {a.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {skill.practice.percent === null ? null : (
                      <p className="hint">
                        {t('skills.practice', {
                          games: skill.practice.games,
                          answered: skill.practice.answered,
                          percent: skill.practice.percent,
                        })}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </section>
  );
}
