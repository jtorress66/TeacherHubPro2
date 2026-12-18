import type { Language, ProjectCriterion } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { TableScroll } from './table-scroll.tsx';

/** The rubric's levels, best first, with the name each one shows. */
export const projectLevels = [
  { level: 4, key: 'skills.projectLevel_4' },
  { level: 3, key: 'skills.projectLevel_3' },
  { level: 2, key: 'skills.projectLevel_2' },
  { level: 1, key: 'skills.projectLevel_1' },
] as const;

/** What students see of a project: its steps by day, the materials and the rubric. */
export function ProjectBrief(props: {
  readonly locale: Locale;
  /** The language the project is written in (WCAG 3.1.2 marks it when it is not the page's). */
  readonly language: Language;
  readonly days: readonly (readonly string[])[];
  readonly materials: readonly string[];
  readonly criteria: readonly ProjectCriterion[];
  /** The heading level of its sections. */
  readonly level?: 2 | 3;
  /** Shown before the steps (the teacher's preview shows the title and problem here). */
  readonly intro?: React.ReactNode;
}) {
  const { locale, days, materials, criteria } = props;
  const t = createTranslator(locale);
  const Heading = props.level === 3 ? 'h3' : 'h2';
  return (
    <div className="stack project-brief" lang={props.language}>
      {props.intro}
      <section className="stack" aria-label={t('skills.projectYourSteps')}>
        <Heading>{t('skills.projectYourSteps')}</Heading>
        <ol className="project-days">
          {days.map((steps, index) => (
            <li key={index} className="project-day">
              <span className="project-day-label" lang={locale}>
                {t('skills.projectDay', { n: index + 1 })}
              </span>
              <ul>
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
      {materials.length === 0 ? null : (
        <section className="stack" aria-label={t('skills.projectMaterials')}>
          <Heading>{t('skills.projectMaterials')}</Heading>
          <ul className="project-materials">
            {materials.map((material) => (
              <li key={material} className="standard-chip">
                {material}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="stack" aria-label={t('skills.projectHowGraded')}>
        <Heading>{t('skills.projectHowGraded')}</Heading>
        <TableScroll>
          <table className="project-rubric">
            <thead lang={locale}>
              <tr>
                <th scope="col">{t('skills.projectCriterion')}</th>
                {projectLevels.map(({ level, key }) => (
                  <th scope="col" key={level}>
                    {t(key)} ({level})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criteria.map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  {row.descriptors.map((descriptor, index) => (
                    <td key={index}>{descriptor}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </section>
    </div>
  );
}
