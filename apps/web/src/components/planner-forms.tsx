'use client';

import { startTransition, useActionState, useState } from 'react';
import {
  activityTypes,
  addDays,
  dokLevels,
  ecaMarks,
  folderColors,
  gradeLevels,
  isGradeLevel,
  materialTypes,
  maxDraftMinutes,
  maxSkills,
  minDraftMinutes,
  planWeekdays,
  standardDomains,
  standardSubjects,
  planSubjects,
  subjectIntegrations,
  type LocalDate,
  type PlanBodyInput,
  type PlanDayInput,
  type GradeLevel,
  type PlanWeekInput,
  type PrChoice,
  type PrSubject,
  type StandardDomain,
  type StandardsListId,
  type StandardSubject,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  folderAction,
  planCommandAction,
  requestDraftAction,
  savePlanAction,
  type PlannerFormState,
} from '../app/_lib/planner-actions.ts';
import { ContentLanguage } from './content-language.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { CurriculumSwitch } from './curriculum-forms.tsx';
import { JobProgress } from './job-progress.tsx';
import { CcCodesPicker } from './cc-codes-picker.tsx';
import { CategoryCodesPicker, useCategoriesWithCodes } from './category-codes-picker.tsx';
import {
  chooseGrade,
  chooseList,
  choicesOf,
  chooseSubject,
  noList,
  standardsLists,
  type StandardsSelection,
} from './standards-selection.ts';
import type { CurriculumChoice } from '../server/curriculum-choices.ts';
import type { StandardsOptions } from '../server/plan-standards-options.ts';
import { prefill } from '../server/form-values.ts';
import {
  Checks,
  ErrorText,
  Hidden,
  Select,
  TextArea,
  type Errors,
  type Option,
} from './form-fields.tsx';
import { StandardsListSelect } from './standards-list-select.tsx';
import { SupportAreasSwitch } from './support-areas-switch.tsx';

const initial: PlannerFormState = {};

function DayFields(props: {
  readonly locale: Locale;
  readonly prefix: string;
  readonly weekday: (typeof planWeekdays)[number];
  readonly day: PlanDayInput | undefined;
  readonly errors: Errors;
}) {
  const t = createTranslator(props.locale);
  const { prefix, day, errors } = props;
  const notes = new Map((day?.activities ?? []).map((a) => [a.type, a.notes ?? '']));
  const dayName = t(`planner.day_${props.weekday}`);
  return (
    <details
      className="plan-day card"
      open={
        Boolean(day?.theme ?? day?.notes) ||
        Object.keys(errors ?? {}).some((name) => name.startsWith(`${prefix}.`))
      }
    >
      <summary>
        {dayName}
        {day?.theme ? `: ${day.theme}` : ''}
      </summary>
      <Field
        id={`${prefix}.theme`}
        name={`${prefix}.theme`}
        label={`${t('planner.theme')} (${dayName})`}
        defaultValue={day?.theme}
        error={errors?.[`${prefix}.theme`]}
      />
      <Checks
        legend={t('planner.dok')}
        name={`${prefix}.dok`}
        values={dokLevels}
        chosen={day?.dok}
        label={(level) => t(`planner.dok_${String(level) as '1'}`)}
      />
      <Checks
        legend={t('planner.eca')}
        name={`${prefix}.eca`}
        values={ecaMarks}
        chosen={day?.eca}
        label={(mark) => t(`planner.eca_${mark}`)}
      />
      <fieldset className="checks">
        <legend>{t('planner.activities')}</legend>
        {activityTypes.map((type) => (
          <div key={type} className="activity">
            <label className="checkbox">
              <input
                type="checkbox"
                name={`${prefix}.activities`}
                value={type}
                defaultChecked={notes.has(type)}
              />{' '}
              {t(`planner.activity_${type}`)}
            </label>
            <input
              name={`${prefix}.activity.${type}`}
              aria-label={t('planner.activityNotes', { activity: t(`planner.activity_${type}`) })}
              defaultValue={notes.get(type) ?? ''}
            />
          </div>
        ))}
      </fieldset>
      <Checks
        legend={t('planner.materials')}
        name={`${prefix}.materials`}
        values={materialTypes}
        chosen={day?.materials}
        label={(material) => t(`planner.material_${material}`)}
      />
      <TextArea
        id={`${prefix}.notes`}
        name={`${prefix}.notes`}
        label={`${t('planner.notes')} (${dayName})`}
        hint={t('planner.notesHint')}
        defaultValue={day?.notes}
        rows={6}
        error={errors?.[`${prefix}.notes`]}
      />
    </details>
  );
}

function WeekFields(props: {
  readonly locale: Locale;
  readonly index: number;
  readonly week: PlanWeekInput;
  readonly errors: Errors;
  readonly selection: StandardsSelection;
  /** The categories the chosen list has codes for; null offers every category's button. */
  readonly withCodes: ReadonlySet<StandardDomain> | null;
  /** The class's grade, to start the US Common Core list on. */
  readonly ccGrade: GradeLevel | null;
  readonly ccSubject: StandardSubject | null;
}) {
  const t = createTranslator(props.locale);
  const { week, errors } = props;
  const prefix = `w${String(props.index)}`;
  return (
    <fieldset className="stack plan-week">
      <legend>{t('planner.week', { number: props.index + 1 })}</legend>
      <Field
        id={`${prefix}.weekStart`}
        name={`${prefix}.weekStart`}
        type="date"
        label={t('planner.weekStart')}
        defaultValue={week.weekStart}
        error={errors?.[`${prefix}.weekStart`]}
      />
      <TextArea
        id={`${prefix}.objective`}
        name={`${prefix}.objective`}
        label={t('planner.objective')}
        defaultValue={week.objective}
        error={errors?.[`${prefix}.objective`]}
      />
      <fieldset className="field-row">
        <legend>{t('planner.skills')}</legend>
        {Array.from({ length: maxSkills }, (_, i) => (
          <Field
            key={i}
            id={`${prefix}.skill.${String(i)}`}
            name={`${prefix}.skill.${String(i)}`}
            label={t('planner.skill', { number: i + 1 })}
            defaultValue={week.skills?.[i]}
          />
        ))}
        <ErrorText id={`${prefix}.skills`} message={errors?.[`${prefix}.skills`]} />
      </fieldset>
      <fieldset className="stack">
        <legend>{t('planner.domainStandards')}</legend>
        <p className="muted small">{t('planner.domainStandardsHint')}</p>
        {standardDomains.map((domain) => (
          <div key={domain} className="pr-category">
            <Field
              id={`${prefix}.domain.${domain}`}
              name={`${prefix}.domain.${domain}`}
              label={t(`planner.domain_${domain}`)}
              defaultValue={(week.domainStandards?.[domain] ?? []).join(', ')}
              error={errors?.[`${prefix}.domain.${domain}`]}
            />
            <CategoryCodesPicker
              locale={props.locale}
              selection={props.selection}
              withCodes={props.withCodes}
              domain={domain}
              categoryLabel={t(`planner.domain_${domain}`)}
              inputId={`${prefix}.domain.${domain}`}
            />
          </div>
        ))}
      </fieldset>
      <TextArea
        id={`${prefix}.standards`}
        name={`${prefix}.standards`}
        label={t('planner.standards')}
        hint={t('planner.standardsHint')}
        defaultValue={(week.standards ?? []).join('\n')}
        error={errors?.[`${prefix}.standards`]}
      />
      <CcCodesPicker
        locale={props.locale}
        inputId={`${prefix}.standards`}
        startGrade={props.ccGrade}
        startSubject={props.ccSubject}
      />
      <p>
        <a href={`/${props.locale}/app/standards?set=cc`} target="_blank" rel="noreferrer">
          {t('planner.browseStandards')}
        </a>
      </p>
      <TextArea
        id={`${prefix}.expectations`}
        name={`${prefix}.expectations`}
        label={t('planner.expectations')}
        defaultValue={week.expectations}
      />
      {planWeekdays.map((weekday, j) => (
        <DayFields
          key={weekday}
          locale={props.locale}
          prefix={`${prefix}.d${String(j)}`}
          weekday={weekday}
          day={week.days?.[j]}
          errors={errors}
        />
      ))}
    </fieldset>
  );
}

/** The publisher's site with resources for planning lessons, as in the original planner. */
const smAprendizajeUrl = 'https://loginsma.smaprendizaje.com';

function SmAprendizaje({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <aside className="sm-aprendizaje no-print" aria-labelledby="sm-aprendizaje-title">
      <div>
        <h3 id="sm-aprendizaje-title">{t('planner.smTitle')}</h3>
        <p className="small">{t('planner.smBody')}</p>
      </div>
      <a
        className="button secondary"
        href={smAprendizajeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t('planner.smButton')}
      </a>
    </aside>
  );
}

/** Which list the plan's "Choose codes" buttons show (Puerto Rico or US Common Core); never saved. */
function StandardsListChoice(props: {
  readonly locale: Locale;
  readonly options: StandardsOptions;
  readonly selection: StandardsSelection;
  readonly startGrade: PrChoice | '';
  readonly onChange: (selection: StandardsSelection) => void;
}) {
  const t = createTranslator(props.locale);
  const { selection, options } = props;
  const choices = choicesOf(selection, options);
  const grades = selection.list === 'none' ? [] : (choices[selection.subject] ?? []);
  const subjectLabel = (subject: string) =>
    selection.list === 'pr'
      ? t(`standards.pr_${subject as PrSubject}`)
      : t(`planner.ccSubject_${subject as StandardSubject}`);
  const gradeLabel = (choice: string) =>
    choice === 'intermediate' || choice === 'high'
      ? t(`standards.level_${choice}`)
      : choice === 'K'
        ? t('drafts.grade_K')
        : choice;
  return (
    <div className="stack">
      <div className="field-row">
        <div className="field">
          <label htmlFor="standards-list">{t('planner.standardsList')}</label>
          <select
            id="standards-list"
            value={selection.list}
            onChange={(event) => {
              const list = standardsLists.find((l) => l === event.target.value) ?? 'none';
              props.onChange(chooseList(list, options, props.startGrade));
            }}
          >
            {standardsLists.map((list) => (
              <option key={list} value={list}>
                {t(`planner.list_${list}`)}
              </option>
            ))}
          </select>
        </div>
        {selection.list === 'none' ? null : (
          <>
            <div className="field">
              <label htmlFor="standards-subject">{t('planner.listSubject')}</label>
              <select
                id="standards-subject"
                value={selection.subject}
                onChange={(event) => {
                  props.onChange(chooseSubject(selection, event.target.value, options));
                }}
              >
                {Object.keys(choices).map((subject) => (
                  <option key={subject} value={subject}>
                    {subjectLabel(subject)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="standards-grade">{t('planner.listGrade')}</label>
              <select
                id="standards-grade"
                value={selection.grade}
                onChange={(event) => {
                  props.onChange(chooseGrade(selection, event.target.value, options));
                }}
              >
                {grades.map((choice) => (
                  <option key={choice} value={choice}>
                    {gradeLabel(choice)}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>
      {selection.list === 'none' ? (
        <p className="muted small">{t('planner.listPickFirst')}</p>
      ) : null}
    </div>
  );
}

function WeeklyFields(props: {
  readonly locale: Locale;
  readonly body: Extract<PlanBodyInput, { kind: 'weekly' }>;
  readonly errors: Errors;
  readonly standardsOptions: StandardsOptions | undefined;
  readonly startGrade: PrChoice | '';
}) {
  const t = createTranslator(props.locale);
  const { body, errors } = props;
  const [selection, setSelection] = useState<StandardsSelection>(
    props.standardsOptions === undefined
      ? noList
      : chooseList(props.standardsOptions.start, props.standardsOptions, props.startGrade),
  );
  const withCodes = useCategoriesWithCodes(selection);
  const ccPlace = props.standardsOptions?.places.cc;
  const ccSubject = standardSubjects.find((subject) => subject === ccPlace?.subject) ?? null;
  const startGrade = ccPlace?.grade ?? props.startGrade;
  const ccGrade = isGradeLevel(startGrade) ? startGrade : null;
  const [first, second] = body.weeks;
  const [hasWeek2, setHasWeek2] = useState(second !== undefined);
  const week1 = first ?? { weekStart: '' };
  const week2 = second ?? {
    weekStart: week1.weekStart === '' ? '' : addDays(week1.weekStart as LocalDate, 7),
  };
  return (
    <>
      <div className="field-row">
        <Field
          id="unit"
          name="unit"
          label={t('planner.unit')}
          defaultValue={body.unit}
          error={errors?.unit}
        />
        <Field id="story" name="story" label={t('planner.story')} defaultValue={body.story} />
        <Field
          id="teacherName"
          name="teacherName"
          label={t('planner.teacherName')}
          defaultValue={body.teacherName}
        />
      </div>
      <Checks
        legend={t('planner.subjectIntegration')}
        name="subjectIntegration"
        values={subjectIntegrations}
        chosen={body.subjectIntegration}
        label={(subject) => t(`planner.subject_${subject}`)}
      />
      <FormAlert message={errors?.weeks} />
      {props.standardsOptions === undefined ? null : (
        <StandardsListChoice
          locale={props.locale}
          options={props.standardsOptions}
          selection={selection}
          startGrade={props.startGrade}
          onChange={setSelection}
        />
      )}
      <WeekFields
        locale={props.locale}
        index={0}
        week={week1}
        errors={errors}
        selection={selection}
        withCodes={withCodes}
        ccGrade={ccGrade}
        ccSubject={ccSubject}
      />
      <label className="checkbox">
        <input
          type="checkbox"
          name="hasWeek2"
          checked={hasWeek2}
          onChange={(event) => {
            setHasWeek2(event.target.checked);
          }}
        />{' '}
        {t('planner.addWeek2')}
      </label>
      {hasWeek2 ? (
        <WeekFields
          locale={props.locale}
          index={1}
          week={week2}
          errors={errors}
          selection={selection}
          withCodes={withCodes}
          ccGrade={ccGrade}
          ccSubject={ccSubject}
        />
      ) : null}
    </>
  );
}

function ConversationalFields(props: {
  readonly locale: Locale;
  readonly body: Extract<PlanBodyInput, { kind: 'conversational_english' }>;
  readonly errors: Errors;
}) {
  const t = createTranslator(props.locale);
  const { body, errors } = props;
  const date = (name: 'lessonDate' | 'lessonDateEnd' | 'testQuizDate', label: string) => (
    <Field
      id={name}
      name={name}
      type="date"
      label={label}
      defaultValue={body[name]}
      error={errors?.[name]}
    />
  );
  const long = (
    name: 'learningObjectives' | 'materials' | 'hook' | 'learningGoal' | 'closure' | 'notes',
    label: string,
    rows = 3,
  ) => (
    <TextArea
      id={name}
      name={name}
      label={label}
      defaultValue={body[name]}
      rows={rows}
      error={errors?.[name]}
      {...(name === 'notes' ? { hint: t('planner.notesHint') } : {})}
    />
  );
  return (
    <>
      <div className="field-row">
        <Field
          id="subject"
          name="subject"
          label={t('planner.ceSubject')}
          defaultValue={body.subject}
        />
        <Field
          id="topic"
          name="topic"
          label={t('planner.topic')}
          defaultValue={body.topic}
          error={errors?.topic}
        />
      </div>
      <div className="field-row">
        {date('lessonDate', t('planner.lessonDate'))}
        {date('lessonDateEnd', t('planner.lessonDateEnd'))}
        {date('testQuizDate', t('planner.testQuizDate'))}
      </div>
      {long('learningObjectives', t('planner.learningObjectives'))}
      {long('materials', t('planner.ceMaterials'))}
      {long('hook', t('planner.hook'))}
      {long('learningGoal', t('planner.learningGoal'))}
      {long('notes', t('planner.ceNotes'), 8)}
      {long('closure', t('planner.closure'))}
    </>
  );
}

export interface PlanEditorProps {
  readonly locale: Locale;
  readonly planId: string;
  readonly title: string | null;
  readonly classId: string | null;
  readonly folderId: string | null;
  readonly body: PlanBodyInput;
  readonly classes: readonly Option[];
  readonly folders: readonly Option[];
  readonly savedOnLoad?: boolean;
  /** The code lists' choices (Puerto Rico and US Common Core); without them the lists are hidden. */
  readonly standardsOptions?: StandardsOptions;
  /** The language AI wrote the plan in, when it did. */
  readonly language?: string | null;
}

/** The whole plan: header, weeks and days (or the Conversational English sections). */
export function PlanEditor(props: PlanEditorProps) {
  const t = createTranslator(props.locale);
  const [state, action, pending] = useActionState(savePlanAction, initial);
  const errors = state.errors;
  const saved = state.saved ?? (props.savedOnLoad && !errors);
  const fieldErrors = errors !== undefined && Object.keys(errors).some((name) => name !== 'form');
  return (
    <ContentLanguage.Provider value={props.language ?? null}>
      <form
        // Submitted by hand so a refused save never clears what the teacher typed (a form
        // `action` resets every field after it runs).
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => {
            action(data);
          });
        }}
        className="stack plan-editor"
        noValidate
        aria-label={t('planner.editTitle')}
        aria-busy={pending}
      >
        <Hidden
          values={{
            locale: props.locale,
            planId: props.planId,
            kind: props.body.kind,
            language: props.language ?? '',
          }}
        />
        <FormAlert
          message={errors?.form ?? (fieldErrors ? t('planner.errors.checkFields') : undefined)}
        />
        {saved ? (
          <p role="status" className="notice">
            {t('planner.saved')}
          </p>
        ) : null}
        <div className="field-row">
          <Field
            id="title"
            name="title"
            label={t('planner.planTitle')}
            hint={t('planner.titleHint')}
            defaultValue={props.title}
            error={errors?.title}
          />
          <Select
            id="classId"
            name="classId"
            label={t('planner.class')}
            empty={t('planner.noClass')}
            options={props.classes}
            defaultValue={props.classId}
            error={errors?.classId}
          />
          <Select
            id="folderId"
            name="folderId"
            label={t('planner.folder')}
            empty={t('planner.noFolder')}
            options={props.folders}
            defaultValue={props.folderId}
            error={errors?.folderId}
          />
        </div>
        <SmAprendizaje locale={props.locale} />
        {props.body.kind === 'weekly' ? (
          <WeeklyFields
            locale={props.locale}
            body={props.body}
            errors={errors}
            standardsOptions={props.standardsOptions}
            startGrade={
              props.standardsOptions?.grade ??
              props.standardsOptions?.classGrades[props.classId ?? ''] ??
              ''
            }
          />
        ) : (
          <ConversationalFields locale={props.locale} body={props.body} errors={errors} />
        )}
        <Submit label={t('planner.save')} />
      </form>
    </ContentLanguage.Provider>
  );
}

/** Duplicate, move, save as template and delete, for a saved plan. */
export function PlanCommands(props: {
  readonly locale: Locale;
  readonly planId: string;
  readonly folderId: string | null;
  readonly nextStart: string;
  readonly folders: readonly Option[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(planCommandAction, initial);
  const hidden = { locale: props.locale, planId: props.planId };
  const sent = prefill(state.values);
  return (
    <div className="stack no-print" key={sent.key}>
      <FormAlert message={state.errors?.form ?? state.errors?.name} />
      <form action={action} className="field-row" aria-label={t('planner.duplicate')}>
        <Hidden values={{ ...hidden, intent: 'duplicate' }} />
        <Field
          id="duplicate-start"
          name="start"
          type="date"
          label={t('planner.duplicateStart')}
          defaultValue={sent.text('start', props.nextStart)}
          error={state.errors?.start ?? state.errors?.['w0.weekStart'] ?? state.errors?.lessonDate}
        />
        <Submit label={t('planner.duplicate')} />
      </form>
      <form action={action} className="field-row" aria-label={t('planner.move')}>
        <Hidden values={{ ...hidden, intent: 'move' }} />
        <Select
          id="move-folder"
          name="folderId"
          label={t('planner.folder')}
          empty={t('planner.noFolder')}
          options={props.folders}
          defaultValue={sent.text('folderId', props.folderId)}
        />
        <Submit label={t('planner.move')} />
      </form>
      <form action={action} className="field-row" aria-label={t('planner.saveAsTemplate')}>
        <Hidden values={{ ...hidden, intent: 'template' }} />
        <Field
          id="template-name"
          name="name"
          label={t('planner.templateName')}
          defaultValue={sent.text('name')}
        />
        <Submit label={t('planner.saveAsTemplate')} />
      </form>
      {state.saved ? (
        <p role="status" className="notice">
          {t('planner.saved')}
        </p>
      ) : null}
      <form action={action}>
        <Hidden values={{ ...hidden, intent: 'delete' }} />
        <button type="submit" className="button secondary">
          {t('planner.delete')}
        </button>
      </form>
    </div>
  );
}

const colorOptions = (locale: Locale): Option[] => {
  const t = createTranslator(locale);
  return folderColors.map((color) => ({ id: color, name: t(`folders.color_${color}`) }));
};

export function NewFolderForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(folderAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      key={`${String(state.version ?? 0)}-${sent.key}`}
      action={action}
      className="field-row"
      aria-label={t('folders.create')}
      noValidate
    >
      <Hidden values={{ locale, intent: 'create' }} />
      <FormAlert message={state.errors?.form} />
      <Field
        id="new-folder-name"
        name="name"
        label={t('folders.name')}
        defaultValue={sent.text('name')}
        error={state.errors?.name}
      />
      <Select
        id="new-folder-color"
        name="color"
        label={t('folders.color')}
        options={colorOptions(locale)}
        defaultValue={sent.text('color')}
      />
      <Submit label={t('folders.create')} />
    </form>
  );
}

export function FolderRow(props: {
  readonly locale: Locale;
  readonly folder: { readonly id: string; readonly name: string; readonly color: string };
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(folderAction, initial);
  const { folder } = props;
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="field-row"
      aria-label={t('folders.renameNamed', { name: folder.name })}
      key={sent.key}
    >
      <Hidden values={{ locale: props.locale, folderId: folder.id }} />
      <FormAlert message={state.errors?.form} />
      <Field
        id={`folder-${folder.id}-name`}
        name="name"
        label={t('folders.name')}
        defaultValue={sent.text('name', folder.name)}
        error={state.errors?.name}
      />
      <Select
        id={`folder-${folder.id}-color`}
        name="color"
        label={t('folders.color')}
        options={colorOptions(props.locale)}
        defaultValue={sent.text('color', folder.color)}
      />
      <button type="submit" name="intent" value="update" className="button secondary">
        {t('folders.save')}
      </button>
      <button
        type="submit"
        name="intent"
        value="delete"
        className="button secondary"
        title={t('folders.deleteHint')}
      >
        {t('folders.delete')}
      </button>
    </form>
  );
}

/** What to ask the AI for: kind, subject, grade, topic and the week. */
export function DraftForm(props: {
  readonly locale: Locale;
  readonly classes: readonly Option[];
  readonly nextMonday: string;
  readonly curriculum: readonly CurriculumChoice[];
  /** The school's main standards list. */
  readonly standardsList: StandardsListId;
  /** TeacherHubPro 2.0 preview: the learning-support switches. */
  readonly learningSupports?: boolean;
}) {
  const t = createTranslator(props.locale);
  const learningSupports = props.learningSupports === true;
  const [state, action] = useActionState(requestDraftAction, initial);
  const errors = state.errors;
  const option = (id: string, name: string): Option => ({ id, name });
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('drafts.title')}
      key={sent.key}
    >
      <Hidden values={{ locale: props.locale }} />
      <FormAlert message={errors?.form} />
      <div className="field-row">
        <Select
          id="kind"
          name="kind"
          label={t('drafts.kind')}
          options={[
            option('weekly', t('planner.kind_weekly')),
            option('conversational_english', t('planner.kind_conversational_english')),
          ]}
          defaultValue={sent.text('kind', 'weekly')}
        />
        <Select
          id="subject"
          name="subject"
          label={t('drafts.subject')}
          options={planSubjects.map((s) => option(s, t(`assistant.subject_${s}`)))}
          defaultValue={sent.text('subject', 'math')}
          error={errors?.subject}
        />
        <Select
          id="grade"
          name="grade"
          label={t('drafts.grade')}
          options={gradeLevels.map((g) => option(g, g === 'K' ? t('drafts.grade_K') : g))}
          defaultValue={sent.text('grade', '4')}
          error={errors?.grade}
        />
      </div>
      <Field
        id="topic"
        name="topic"
        label={t('drafts.topic')}
        defaultValue={sent.text('topic')}
        error={errors?.topic}
        required
      />
      <div className="field-row">
        <Select
          id="difficulty"
          name="difficulty"
          label={t('drafts.difficulty')}
          options={(['easy', 'medium', 'hard'] as const).map((d) =>
            option(d, t(`drafts.difficulty_${d}`)),
          )}
          defaultValue={sent.text('difficulty', 'medium')}
        />
        <Field
          id="durationMinutes"
          name="durationMinutes"
          type="number"
          min={minDraftMinutes}
          max={maxDraftMinutes}
          label={t('drafts.duration')}
          defaultValue={sent.text('durationMinutes', 45)}
          error={errors?.durationMinutes}
        />
        <Field
          id="start"
          name="start"
          type="date"
          label={t('drafts.start')}
          defaultValue={sent.text('start', props.nextMonday)}
          error={errors?.start}
        />
        <Select
          id="classId"
          name="classId"
          label={t('drafts.class')}
          empty={t('planner.noClass')}
          options={props.classes}
          defaultValue={sent.text('classId')}
          error={errors?.classId}
        />
      </div>
      <TextArea
        id="instructions"
        name="instructions"
        label={t('drafts.instructions')}
        defaultValue={sent.text('instructions')}
        error={errors?.instructions}
      />
      <StandardsListSelect
        locale={props.locale}
        schoolList={props.standardsList}
        sent={sent}
        error={errors?.standardsList}
      />
      {learningSupports ? (
        <SupportAreasSwitch locale={props.locale} chosen={sent.all('supports')} />
      ) : null}
      <CurriculumSwitch
        locale={props.locale}
        choices={props.curriculum}
        defaultChecked={sent.checked('followCurriculum', true)}
      />
      <Submit label={t('drafts.submit')} />
    </form>
  );
}

export function DraftProgress(props: {
  readonly locale: Locale;
  readonly jobId: string;
  readonly intervalMs?: number;
}) {
  const t = createTranslator(props.locale);
  const plans = `/${props.locale}/app/plans`;
  return (
    <JobProgress
      locale={props.locale}
      jobId={props.jobId}
      doneHref={`${plans}/new?draft=${props.jobId}`}
      retryHref={`${plans}/draft`}
      labels={{
        working: t('drafts.working'),
        failed: t('drafts.failed'),
        tryAgain: t('drafts.tryAgain'),
        open: t('drafts.open'),
      }}
      {...(props.intervalMs === undefined ? {} : { intervalMs: props.intervalMs })}
    />
  );
}
