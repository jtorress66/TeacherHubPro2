'use client';

import { useActionState } from 'react';
import { assistantSubjects, gradeLevels, outlineRanges } from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import {
  addSourceAction,
  editOutlineAction,
  findSourcesAction,
  saveCourseDetailsAction,
  shareCourseAction,
  startCourseAction,
  writeLessonAction,
  type CourseFormState,
} from '../../app/_lib/course-actions.ts';
import { prefill } from '../../server/form-values.ts';
import { ErrorText, Hidden, Select, TextArea, type Option } from '../form-fields.tsx';
import { Field, FormAlert, Submit } from '../forms.tsx';
import { MoreOptions } from '../more-options.tsx';
import { StandardsListSelect, type SchoolLists } from '../standards-list-select.tsx';

const initial: CourseFormState = {};

/**
 * Starts a course from what is needed first: what it is about, the subject, the grade and how
 * many units. AI suggests the rest, or the teacher writes it.
 */
export function StartCourseForm(props: {
  readonly locale: Locale;
  readonly standardsList: SchoolLists;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(startCourseAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  return (
    <form
      action={action}
      className="card stack"
      noValidate
      aria-label={t('courses.create')}
      key={sent.key}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      <Field
        id="course-title"
        name="title"
        label={t('courses.name')}
        hint={t('courses.nameHint')}
        defaultValue={sent.text('title')}
        error={errors?.title}
        required
      />
      <div className="field-row">
        <Select
          id="course-subject"
          name="subject"
          label={t('assistant.subject')}
          empty={t('planner.pickSubject')}
          options={assistantSubjects.map((id) => ({ id, name: t(`assistant.subject_${id}`) }))}
          defaultValue={sent.text('subject')}
          error={errors?.subject}
        />
        <Select
          id="course-grade"
          name="grade"
          label={t('assistant.grade')}
          empty={t('planner.pickGrade')}
          options={gradeLevels.map((id) => ({ id, name: id === 'K' ? t('drafts.grade_K') : id }))}
          defaultValue={sent.text('grade')}
          error={errors?.grade}
        />
        <Field
          id="course-units"
          name="units"
          type="number"
          min={outlineRanges.units.min}
          max={outlineRanges.units.max}
          label={t('courses.units')}
          defaultValue={sent.text('units', outlineRanges.units.default)}
          error={errors?.units}
        />
      </div>
      <MoreOptions
        locale={locale}
        contains={[
          t('courses.lessonsPerUnit'),
          t('assistant.language'),
          t('planner.standardsList'),
          t('courses.notes'),
        ]}
        errors={errors}
        fields={['lessonsPerUnit', 'language', 'standardsList', 'standardsCourse', 'notes']}
        startOpen={(sent.text('notes') ?? '') !== ''}
      >
        <div className="field-row">
          <Field
            id="course-lessons"
            name="lessonsPerUnit"
            type="number"
            min={outlineRanges.lessonsPerUnit.min}
            max={outlineRanges.lessonsPerUnit.max}
            label={t('courses.lessonsPerUnit')}
            defaultValue={sent.text('lessonsPerUnit', outlineRanges.lessonsPerUnit.default)}
            error={errors?.lessonsPerUnit}
          />
          <Select
            id="course-language"
            name="language"
            label={t('assistant.language')}
            options={locales.map((id) => ({ id, name: localeInfo[id].nativeName }))}
            defaultValue={sent.text('language', locale)}
          />
        </div>
        <StandardsListSelect
          locale={locale}
          lists={props.standardsList}
          sent={sent}
          errors={errors}
          hints={{ list: t('courses.listHint'), course: t('courses.courseHint') }}
        />
        <TextArea
          id="course-notes"
          name="notes"
          label={t('courses.notes')}
          hint={t('courses.notesHint')}
          defaultValue={sent.text('notes')}
          error={errors?.notes}
        />
      </MoreOptions>
      <p className="hint">{t('courses.suggestHint')}</p>
      <div className="button-row">
        <button type="submit" className="button" name="how" value="ai">
          {t('courses.suggest')}
        </button>
        <button type="submit" className="button secondary" name="how" value="own">
          {t('courses.byHand')}
        </button>
      </div>
    </form>
  );
}

function SavedNote({ state, text }: { readonly state: CourseFormState; readonly text: string }) {
  return state.saved === true ? (
    <p role="status" className="notice">
      {text}
    </p>
  ) : null;
}

/** The course's own words, and whether lessons open one after another. */
export function CourseDetailsForm(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly title: string;
  readonly description: string | null;
  readonly inOrder: boolean;
}) {
  const { locale, courseId } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveCourseDetailsAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('courses.details')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, courseId }} />
      <SavedNote state={state} text={t('courses.saved')} />
      <Field
        id="course-title"
        name="title"
        label={t('courses.fieldTitle')}
        defaultValue={sent.text('title', props.title)}
        error={state.errors?.title}
        required
      />
      <TextArea
        id="course-description"
        name="description"
        label={t('courses.description')}
        defaultValue={sent.text('description', props.description)}
        error={state.errors?.description}
        rows={2}
      />
      <label className="checkbox">
        <input
          type="checkbox"
          name="inOrder"
          defaultChecked={sent.checked('inOrder', props.inOrder)}
        />{' '}
        {t('courses.inOrder')}
      </label>
      <Submit label={t('courses.save')} />
    </form>
  );
}

/** A title and a button, in one line: adds or renames a unit or a lesson. */
export function OutlineTitleForm(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly id: string;
  readonly change: 'add_unit' | 'rename_unit' | 'add_lesson';
  readonly unitId?: string;
  readonly label: string;
  readonly button: string;
  readonly title?: string;
}) {
  const { locale, courseId, id, change, unitId } = props;
  const [state, action] = useActionState(editOutlineAction, initial);
  const sent = prefill(state.values);
  const error = state.errors?.title;
  return (
    <form
      action={action}
      className="title-form"
      noValidate
      aria-label={props.button}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, courseId, change, ...(unitId === undefined ? {} : { unitId }) }} />
      <div className="field">
        <label htmlFor={id}>{props.label}</label>
        <input
          id={id}
          name="title"
          defaultValue={sent.text('title', props.title)}
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={error === undefined ? undefined : `${id}-error`}
          required
        />
        <ErrorText id={id} message={error} />
      </div>
      <button type="submit" className="button secondary">
        {props.button}
      </button>
    </form>
  );
}

/** "Write with AI", which says so when it cannot start. */
export function WriteLessonButton(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly lessonId: string;
  readonly label: string;
  /** What a screen reader hears, starting with the words on the button. */
  readonly name?: string;
  readonly className?: string;
}) {
  const { locale, courseId, lessonId } = props;
  const [state, action, pending] = useActionState(writeLessonAction, initial);
  return (
    <form action={action} className="stack">
      <Hidden values={{ locale, courseId, lessonId }} />
      <FormAlert message={state.errors?.form} />
      <div>
        <button
          type="submit"
          className={props.className ?? 'button'}
          disabled={pending}
          aria-label={props.name}
        >
          {props.label}
        </button>
      </div>
    </form>
  );
}

/** The classes that see the course; nothing is ticked for the teacher. */
export function ShareCourseForm(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly classes: readonly Option[];
  readonly classIds: readonly string[];
}) {
  const { locale, courseId } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(shareCourseAction, initial);
  const sent = prefill(state.values);
  const ticked = new Set(sent.all('classIds', props.classIds));
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('courses.share')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, courseId }} />
      <FormAlert message={state.errors?.form ?? state.errors?.classIds} />
      <SavedNote state={state} text={t('courses.shareSaved', { count: props.classIds.length })} />
      <fieldset className="checks toggle-chips">
        <legend>{t('courses.shareClasses')}</legend>
        {props.classes.map(({ id, name }) => (
          <label key={id} className="toggle-chip">
            <input type="checkbox" name="classIds" value={id} defaultChecked={ticked.has(id)} />
            <span>{name}</span>
          </label>
        ))}
      </fieldset>
      <Submit label={t('courses.shareSave')} />
    </form>
  );
}

/** "Find sources": trusted sites only, within the teacher's month. */
export function FindSourcesForm(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly lessonId: string;
  readonly again: boolean;
}) {
  const { locale, courseId, lessonId } = props;
  const t = createTranslator(locale);
  const [state, action, pending] = useActionState(findSourcesAction, initial);
  return (
    <form action={action} className="stack">
      <Hidden values={{ locale, courseId, lessonId }} />
      <FormAlert message={state.errors?.form} />
      <div>
        <button type="submit" className="button secondary" disabled={pending}>
          {t(props.again ? 'courses.findAgain' : 'courses.find')}
        </button>
      </div>
    </form>
  );
}

/** A book, page or website of the teacher's own. */
export function AddSourceForm(props: {
  readonly locale: Locale;
  readonly courseId: string;
  readonly lessonId: string;
}) {
  const { locale, courseId, lessonId } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(addSourceAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('courses.addSource')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, courseId, lessonId }} />
      <div className="field-row">
        <Field
          id="source-title"
          name="sourceTitle"
          label={t('courses.sourceTitle')}
          defaultValue={sent.text('sourceTitle')}
          error={state.errors?.sourceTitle}
          required
        />
        <Field
          id="source-url"
          name="sourceUrl"
          type="url"
          label={t('courses.sourceUrl')}
          defaultValue={sent.text('sourceUrl')}
          error={state.errors?.sourceUrl}
        />
      </div>
      <Submit label={t('courses.addSourceYes')} />
    </form>
  );
}
