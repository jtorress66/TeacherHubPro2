import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  contentLabels,
  planWeekdays,
  type SharedContent,
  type SharedContentOf,
  type SharedKind,
  type SharedResource,
} from '@thp/domain';
import { createTranslator, localeInfo, type Locale, type Translate } from '@thp/i18n';

/** A subject, grade and language line, as cards and pages show it. */
export function sharedFacts(resource: SharedResource, t: Translate): string[] {
  return [
    resource.subject === null ? null : t(`assistant.subject_${resource.subject}`),
    resource.grade === null
      ? null
      : resource.grade === 'K'
        ? t('drafts.grade_K')
        : t('skills.libraryGradeN', { grade: resource.grade }),
    localeInfo[resource.language].nativeName,
  ].filter((fact): fact is string => fact !== null);
}

export function SharedStatus(props: { readonly resource: SharedResource; readonly t: Translate }) {
  const { resource, t } = props;
  return (
    <span className={`badge library-status library-status-${resource.status}`}>
      {t(`skills.libraryStatus_${resource.status}`)}
    </span>
  );
}

/** One share in the library's grid. */
export function SharedCard(props: {
  readonly locale: Locale;
  readonly resource: SharedResource;
  readonly author: string;
}) {
  const { locale, resource, author } = props;
  const t = createTranslator(locale);
  const kind = resource.content.kind;
  return (
    <li className={`card library-card library-kind-${kind}`} data-testid="library-card">
      <p className={`library-kind library-kind-label-${kind}`}>{t(`skills.libraryKind_${kind}`)}</p>
      <h3 lang={resource.language}>
        <Link href={`/${locale}/app/library/${resource.id}`}>{resource.title}</Link>
      </h3>
      {resource.summary === null ? null : (
        <p className="library-summary" lang={resource.language}>
          {resource.summary}
        </p>
      )}
      <p className="library-facts">{sharedFacts(resource, t).join(' · ')}</p>
      <p className="library-meta">
        <span>{t('skills.libraryBy', { name: author })}</span>
        <span>{t('skills.libraryCopies', { count: String(resource.copies) })}</span>
      </p>
    </li>
  );
}

function Section(props: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="library-preview-part">
      <h3>{props.title}</h3>
      {props.children}
    </section>
  );
}

const List = ({ items }: { readonly items: readonly string[] }) =>
  items.length === 0 ? null : (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );

/** "Label: text" lines for the parts that have text. */
function Lines(props: { readonly lines: readonly (readonly [string, string | null])[] }) {
  const shown = props.lines.filter(([, value]) => value !== null && value.trim() !== '');
  return shown.length === 0 ? null : (
    <dl className="library-lines">
      {shown.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlanPreview({ content, t }: { content: SharedContentOf<'plan'>; t: Translate }) {
  const { body } = content;
  if (body.kind === 'conversational_english') {
    return (
      <Lines
        lines={[
          [t('planner.topic'), body.topic],
          [t('planner.learningObjectives'), body.learningObjectives],
          [t('planner.materials'), body.materials],
          [t('planner.hook'), body.hook],
          [t('planner.learningGoal'), body.learningGoal],
          [t('planner.closure'), body.closure],
          [t('planner.notes'), body.notes],
        ]}
      />
    );
  }
  return (
    <>
      <Lines
        lines={[
          [t('planner.unit'), body.unit],
          [t('planner.story'), body.story],
        ]}
      />
      {body.weeks.map((week, index) => (
        <Section key={week.weekStart} title={t('skills.libraryWeekN', { n: String(index + 1) })}>
          <Lines
            lines={[
              [t('planner.objective'), week.objective],
              [t('skills.librarySkills'), week.skills.join(', ')],
              [t('planner.expectations'), week.expectations],
            ]}
          />
          <ol className="library-days">
            {week.days.map((day, dayIndex) => {
              const weekday = planWeekdays[dayIndex] ?? 'Mon';
              const notes = [day.theme, day.notes, ...day.activities.map((a) => a.notes)].filter(
                (text): text is string => text !== null && text.trim() !== '',
              );
              return (
                <li key={weekday}>
                  <strong>{t(`planner.day_${weekday}`)}</strong>
                  <List items={notes} />
                </li>
              );
            })}
          </ol>
        </Section>
      ))}
    </>
  );
}

function GamePreview({ content }: { content: SharedContentOf<'game'>; t: Translate }) {
  return (
    <ol className="library-items">
      {contentLabels(content.content).map((label, index) => (
        <li key={index}>{label}</li>
      ))}
    </ol>
  );
}

function RubricPreview({ content, t }: { content: SharedContentOf<'rubric'>; t: Translate }) {
  return (
    <div className="table-scroll">
      <table className="library-rubric">
        <thead>
          <tr>
            <th scope="col">{t('skills.projectCriterion')}</th>
            {content.levels.map((level) => (
              <th scope="col" key={level.label}>
                {level.label} ({level.points})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {content.criteria.map((criterion) => (
            <tr key={criterion.name}>
              <th scope="row">{criterion.name}</th>
              {criterion.descriptors.map((text, index) => (
                <td key={index}>{text}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProjectPreview({ content, t }: { content: SharedContentOf<'project'>; t: Translate }) {
  const project = content.content;
  return (
    <>
      <Lines
        lines={[
          [t('skills.projectScenario'), project.scenario],
          [t('skills.projectAngle'), content.angle],
        ]}
      />
      <ol className="library-days">
        {project.days.map((steps, index) => (
          <li key={index}>
            <strong>{t('skills.projectDay', { n: String(index + 1) })}</strong>
            <List items={steps} />
          </li>
        ))}
      </ol>
      <Section title={t('skills.projectMaterials')}>
        <List items={project.materials} />
      </Section>
      <Section title={t('skills.projectDeliverables')}>
        <List items={project.deliverables} />
      </Section>
      <Section title={t('skills.projectRubric')}>
        <List items={project.criteria.map((c) => `${c.name}: ${c.descriptors.join(' / ')}`)} />
      </Section>
    </>
  );
}

type Preview<K extends SharedKind> = (props: {
  content: SharedContentOf<K>;
  t: Translate;
}) => ReactNode;

const previews: { readonly [K in SharedKind]: Preview<K> } = {
  plan: PlanPreview,
  game: GamePreview,
  rubric: RubricPreview,
  project: ProjectPreview,
};

/** The work inside a share, read-only, in the share's own language. */
export function SharedPreview(props: { readonly resource: SharedResource; readonly t: Translate }) {
  const { resource, t } = props;
  const content: SharedContent = resource.content;
  const Render = previews[content.kind] as Preview<SharedKind>;
  return (
    <div className="library-preview" lang={resource.language}>
      <Render content={content} t={t} />
    </div>
  );
}
