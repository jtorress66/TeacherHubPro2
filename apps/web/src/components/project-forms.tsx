'use client';

import { useActionState } from 'react';
import { projectLimits, type Project, type StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  assignProjectAction,
  deleteProjectAction,
  requestProjectAction,
  saveProjectAction,
  type ProjectFormState,
} from '../app/_lib/project-actions.ts';
import { ContentLanguage } from './content-language.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { ErrorText, Hidden, Select, TextArea, type Option } from './form-fields.tsx';
import { prefill } from '../server/form-values.ts';
import { SupportAreasSwitch } from './support-areas-switch.tsx';
import { projectLevels } from './project-view.tsx';

const initial: ProjectFormState = {};

/** The form's message for a field that has no input of its own. */
const generalError = (
  errors: ProjectFormState['errors'],
  own: readonly string[],
): string | undefined => Object.entries(errors ?? {}).find(([field]) => !own.includes(field))?.[1];

/** Standards, an optional real-world angle and the days: asks the AI for a draft. */
export function NewProjectForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly suggestions: readonly StandardInfo[];
  /** Learning differences preview: the learning-support switches. */
  readonly learningSupports?: boolean;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(requestProjectAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const ticked = sent.all('standards', []);
  return (
    <form
      action={action}
      className="card stack project-new"
      aria-label={t('skills.projectNew')}
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale, classId: props.classId }} />
      <h2>{t('skills.projectNew')}</h2>
      <FormAlert message={generalError(errors, ['standards', 'angle', 'days'])} />
      <fieldset className="stack project-standards" aria-describedby="project-standards-error">
        <legend>{t('skills.projectStandards')}</legend>
        {props.suggestions.length === 0 ? null : (
          <ul className="project-suggestions">
            {props.suggestions.map((standard) => (
              <li key={standard.code}>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    name="standards"
                    value={standard.code}
                    defaultChecked={ticked.includes(standard.code)}
                  />{' '}
                  <span className="standard-chip">{standard.code}</span>
                  {standard.description === null ? null : (
                    <span className="hint"> {standard.description}</span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        )}
        <Field
          id="project-typed"
          name="typed"
          label={t('skills.projectTyped')}
          hint={t('skills.projectTypedHint')}
          defaultValue={sent.text('typed')}
        />
        <ErrorText id="project-standards" message={errors.standards} />
      </fieldset>
      <TextArea
        id="project-angle"
        name="angle"
        label={t('skills.projectAngle')}
        hint={t('skills.projectAngleHint')}
        defaultValue={sent.text('angle')}
        error={errors.angle}
        rows={2}
      />
      <Field
        id="project-days"
        name="days"
        type="number"
        min={projectLimits.days.min}
        max={projectLimits.days.max}
        label={t('skills.projectDays')}
        defaultValue={sent.text('days', '5')}
        error={errors.days}
      />
      {props.learningSupports === true ? (
        <SupportAreasSwitch locale={locale} chosen={sent.all('supports', [])} />
      ) : null}
      <p className="hint ai-hint">{t('skills.projectPrivacy')}</p>
      <div>
        <Submit label={t('skills.projectDraft')} />
      </div>
    </form>
  );
}

const editFields = ['title', 'scenario', 'days', 'materials', 'deliverables', 'criteria'];

/** The draft as a form: title, problem, each day's steps, materials, parts and the rubric. */
export function ProjectEditor(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly project: Project;
}) {
  const { locale, project } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveProjectAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const deliverables = Array.from(
    { length: projectLimits.deliverables.max },
    (_, part) => project.deliverables[part] ?? '',
  );
  const criteria = Array.from(
    { length: projectLimits.criteria.max },
    (_, row) => project.criteria[row] ?? { name: '', descriptors: ['', '', '', ''] },
  );
  return (
    <form
      action={action}
      className="card stack project-editor"
      aria-label={t('skills.projectEdit')}
      key={sent.key}
      noValidate
    >
      <Hidden
        values={{
          locale,
          classId: props.classId,
          projectId: project.id,
          dayCount: String(project.days.length),
        }}
      />
      <h2>{t('skills.projectEdit')}</h2>
      <FormAlert message={generalError(errors, editFields)} />
      <ContentLanguage.Provider value={project.language}>
        <Field
          id="project-title"
          name="title"
          label={t('skills.projectTitle')}
          defaultValue={sent.text('title', project.title)}
          error={errors.title}
        />
        <TextArea
          id="project-scenario"
          name="scenario"
          label={t('skills.projectScenario')}
          defaultValue={sent.text('scenario', project.scenario)}
          error={errors.scenario}
          rows={4}
        />
        <fieldset className="stack" aria-describedby="project-days-error">
          <legend>{t('skills.projectStepsLabel')}</legend>
          <p className="hint">{t('skills.projectOnePerLine')}</p>
          <div className="project-day-fields">
            {project.days.map((steps, day) => (
              <TextArea
                key={day}
                id={`project-day-${String(day)}`}
                name={`day-${String(day)}`}
                label={t('skills.projectDay', { n: day + 1 })}
                defaultValue={sent.text(`day-${String(day)}`, steps.join('\n'))}
                rows={3}
              />
            ))}
          </div>
          <ErrorText id="project-days" message={errors.days} />
        </fieldset>
        <TextArea
          id="project-materials"
          name="materials"
          label={t('skills.projectMaterials')}
          hint={t('skills.projectOnePerLine')}
          defaultValue={sent.text('materials', project.materials.join('\n'))}
          error={errors.materials}
          rows={3}
        />
        <fieldset className="stack" aria-describedby="project-deliverables-error">
          <legend>{t('skills.projectDeliverables')}</legend>
          <p className="hint">{t('skills.projectDeliverablesHint')}</p>
          {deliverables.map((part, index) => (
            <TextArea
              key={index}
              id={`project-deliverable-${String(index)}`}
              name={`deliverable-${String(index)}`}
              label={t('skills.projectDeliverable', { n: index + 1 })}
              defaultValue={sent.text(`deliverable-${String(index)}`, part)}
              rows={2}
            />
          ))}
          <ErrorText id="project-deliverables" message={errors.deliverables} />
        </fieldset>
        <fieldset className="stack" aria-describedby="project-criteria-error">
          <legend>{t('skills.projectRubric')}</legend>
          <p className="hint">{t('skills.projectRubricHint')}</p>
          {criteria.map((row, index) => (
            <div key={index} className="project-criterion">
              <Field
                id={`project-criterion-${String(index)}`}
                name={`criterion-${String(index)}-name`}
                label={t('skills.projectCriterionN', { n: index + 1 })}
                defaultValue={sent.text(`criterion-${String(index)}-name`, row.name)}
              />
              <div className="project-levels">
                {projectLevels.map(({ level, key }, column) => {
                  const name = `criterion-${String(index)}-level-${String(column)}`;
                  return (
                    <div className="field" key={level}>
                      <label htmlFor={`project-${name}`}>
                        <span className="visually-hidden">
                          {t('skills.projectLevelFor', {
                            level: t(key),
                            n: index + 1,
                          })}
                        </span>
                        <span aria-hidden="true">{t(key)}</span>
                      </label>
                      <input
                        id={`project-${name}`}
                        name={name}
                        lang={project.language}
                        defaultValue={sent.text(name, row.descriptors[column] ?? '') ?? ''}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <ErrorText id="project-criteria" message={errors.criteria} />
        </fieldset>
      </ContentLanguage.Provider>
      <div>
        <Submit label={t('skills.projectSave')} />
      </div>
    </form>
  );
}

/** The grade category, points and due date; approves the saved draft. */
export function AssignProjectForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly projectId: string;
  readonly categories: readonly Option[];
  /** The category to choose first: the class's project category when it has one. */
  readonly category: string;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(assignProjectAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  return (
    <form
      action={action}
      className="card stack project-assign"
      aria-label={t('skills.projectAssignTitle')}
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale, classId: props.classId, projectId: props.projectId }} />
      <h2>{t('skills.projectAssignTitle')}</h2>
      <p className="hint">{t('skills.projectAssignHint')}</p>
      <FormAlert message={generalError(errors, ['categoryId', 'points', 'dueDate'])} />
      <Select
        id="project-category"
        name="categoryId"
        label={t('skills.projectCategory')}
        options={props.categories}
        defaultValue={sent.text('categoryId', props.category)}
        error={errors.categoryId}
      />
      <div className="field-row">
        <Field
          id="project-points"
          name="points"
          type="number"
          min={1}
          max={projectLimits.points.max}
          label={t('skills.projectPoints')}
          defaultValue={sent.text('points', '20')}
          error={errors.points}
        />
        <Field
          id="project-due"
          name="dueDate"
          type="date"
          label={t('skills.projectDue')}
          defaultValue={sent.text('dueDate')}
          error={errors.dueDate}
        />
      </div>
      <label className="checkbox">
        <input type="checkbox" name="saveRubric" defaultChecked={sent.checked('saveRubric')} />{' '}
        {t('skills.projectSaveRubric')}
      </label>
      <div>
        <Submit label={t('skills.projectAssign')} />
      </div>
    </form>
  );
}

export function DeleteProjectForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly projectId: string;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(deleteProjectAction, initial);
  return (
    <form action={action} className="project-delete">
      <Hidden
        values={{ locale: props.locale, classId: props.classId, projectId: props.projectId }}
      />
      <FormAlert message={Object.values(state.errors ?? {})[0]} />
      <Submit label={t('skills.projectDelete')} tone="danger" />
    </form>
  );
}
