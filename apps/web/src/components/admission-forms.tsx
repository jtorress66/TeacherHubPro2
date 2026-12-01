'use client';

import { useActionState, useState } from 'react';
import {
  admissionGrades,
  applicantGenders,
  applicationStatuses,
  heardFromOptions,
  maxApplicants,
  type AdmissionSettings,
} from '@thp/domain';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';
import {
  enrollApplicantAction,
  saveAdmissionSettingsAction,
  submitApplicationAction,
  updateApplicationAction,
  type AdmissionFormState,
} from '../app/_lib/admission-actions.ts';
import { prefill, type Prefill } from '../server/form-values.ts';
import { Checks, ErrorText, Hidden, Select, TextArea, type Option } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: AdmissionFormState = {};
type Errors = Readonly<Record<string, string>> | undefined;

/** Turns applications on or off and chooses the grades and school years offered. */
export function AdmissionSettingsForm({
  locale,
  settings,
}: {
  readonly locale: Locale;
  readonly settings: AdmissionSettings | null;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveAdmissionSettingsAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('admissions.setupHeading')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('admissions.saved')}
        </p>
      ) : null}
      <label className="checkbox">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={sent.checked('enabled', settings?.enabled ?? false)}
        />{' '}
        {t('admissions.enabled')}
      </label>
      <Checks
        legend={t('admissions.grades')}
        name="grades"
        values={admissionGrades}
        chosen={sent.all('grades', settings?.grades ?? [])}
        label={(grade) => t(`admissions.grade_${grade}`)}
        error={errors?.grades}
      />
      <TextArea
        id="admission-years"
        name="schoolYears"
        label={t('admissions.schoolYears')}
        hint={t('admissions.schoolYearsHint')}
        rows={3}
        defaultValue={sent.text('schoolYears', settings?.schoolYears.join('\n') ?? '')}
        error={errors?.schoolYears}
      />
      <TextArea
        id="admission-welcome"
        name="welcome"
        label={t('admissions.welcome')}
        hint={t('admissions.welcomeHint')}
        rows={3}
        defaultValue={sent.text('welcome', settings?.welcome ?? '')}
        error={errors?.welcome}
      />
      <TextArea
        id="admission-welcome-es"
        name="welcomeEs"
        label={t('admissions.welcomeEs')}
        rows={3}
        defaultValue={sent.text('welcomeEs', settings?.welcomeEs ?? '')}
        error={errors?.welcomeEs}
      />
      <div>
        <Submit label={t('admissions.save')} />
      </div>
    </form>
  );
}

/** A text field of the public form, named by its place ("guardian1.email"). */
function Text({
  name,
  label,
  t,
  sent,
  errors,
  required = false,
  type = 'text',
  hint,
}: {
  readonly name: string;
  readonly label: string;
  readonly t: Translate;
  readonly sent: Prefill;
  readonly errors: Errors;
  readonly required?: boolean;
  readonly type?: string;
  readonly hint?: string;
}) {
  return (
    <Field
      id={name}
      name={name}
      type={type}
      label={required ? `${label} ${t('admissions.requiredMark')}` : label}
      defaultValue={sent.text(name)}
      error={errors?.[name]}
      required={required}
      {...(hint === undefined ? {} : { hint })}
    />
  );
}

function GuardianFields({
  prefix,
  heading,
  hint,
  required,
  t,
  sent,
  errors,
}: {
  readonly prefix: 'guardian1' | 'guardian2';
  readonly heading: string;
  readonly hint?: string;
  readonly required: boolean;
  readonly t: Translate;
  readonly sent: Prefill;
  readonly errors: Errors;
}) {
  const field = (name: string, label: string, isRequired: boolean, type = 'text') => (
    <Text
      name={`${prefix}.${name}`}
      label={label}
      t={t}
      sent={sent}
      errors={errors}
      required={isRequired}
      type={type}
    />
  );
  return (
    <fieldset className="stack application-part">
      <legend>{heading}</legend>
      {hint === undefined ? null : <p className="hint">{hint}</p>}
      <div className="field-row">
        {field('firstName', t('admissions.firstName'), required)}
        {field('middleName', t('admissions.middleName'), false)}
        {field('lastName', t('admissions.lastName'), required)}
      </div>
      <div className="field-row">
        {field('email', t('admissions.email'), required, 'email')}
        {field('emailConfirm', t('admissions.emailConfirm'), required, 'email')}
      </div>
      <div className="field-row">
        {field('cellPhone', t('admissions.cellPhone'), false, 'tel')}
        {field('workPhone', t('admissions.workPhone'), false, 'tel')}
      </div>
    </fieldset>
  );
}

/**
 * The public application: guardians, home address, one to five students (added on the page),
 * how the family heard of the school, notes and the guardian's consent.
 */
export function PublicApplicationForm({
  locale,
  code,
  grades,
  schoolYears,
}: {
  readonly locale: Locale;
  readonly code: string;
  readonly grades: readonly string[];
  readonly schoolYears: readonly string[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(submitApplicationAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const sentStudents = [0, 1, 2, 3, 4].filter(
    (i) => sent.text(`students.${String(i)}.firstName`) !== undefined,
  ).length;
  const [count, setCount] = useState(Math.max(1, sentStudents));
  const option = (id: string, name: string): Option => ({ id, name });
  const errorFor = (name: string) => errors?.[name];
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('admissions.submit')}
      key={sent.key}
    >
      <Hidden values={{ locale, code }} />
      <FormAlert message={errors?.form ?? errors?.school} />
      <GuardianFields
        prefix="guardian1"
        heading={t('admissions.guardian1Heading')}
        required
        t={t}
        sent={sent}
        errors={errors}
      />
      <GuardianFields
        prefix="guardian2"
        heading={t('admissions.guardian2Heading')}
        hint={t('admissions.guardian2Hint')}
        required={false}
        t={t}
        sent={sent}
        errors={errors}
      />
      <fieldset className="stack application-part">
        <legend>{t('admissions.addressHeading')}</legend>
        <Text
          name="address.street"
          label={t('admissions.street')}
          t={t}
          sent={sent}
          errors={errors}
          required
        />
        <div className="field-row">
          <Text
            name="address.city"
            label={t('admissions.city')}
            t={t}
            sent={sent}
            errors={errors}
            required
          />
          <Text
            name="address.region"
            label={t('admissions.region')}
            t={t}
            sent={sent}
            errors={errors}
            required
          />
        </div>
        <div className="field-row">
          <Text
            name="address.postalCode"
            label={t('admissions.postalCode')}
            t={t}
            sent={sent}
            errors={errors}
            required
          />
          <Text
            name="address.country"
            label={t('admissions.country')}
            t={t}
            sent={sent}
            errors={errors}
            required
          />
        </div>
        <Text
          name="address.homePhone"
          label={t('admissions.homePhone')}
          type="tel"
          hint={t('admissions.phoneHint')}
          t={t}
          sent={sent}
          errors={errors}
          required
        />
      </fieldset>
      <section className="stack" aria-labelledby="students-heading">
        <h2 id="students-heading">{t('admissions.studentsHeading')}</h2>
        <FormAlert message={errorFor('students')} />
        {Array.from({ length: count }, (_, index) => {
          const n = String(index);
          const at = (name: string) => `students.${n}.${name}`;
          return (
            <fieldset key={n} className="stack application-part" data-testid="applicant">
              <legend>{t('admissions.studentHeading', { number: index + 1 })}</legend>
              <div className="field-row">
                <Text
                  name={at('firstName')}
                  label={t('admissions.firstName')}
                  t={t}
                  sent={sent}
                  errors={errors}
                  required
                />
                <Text
                  name={at('middleName')}
                  label={t('admissions.middleName')}
                  t={t}
                  sent={sent}
                  errors={errors}
                />
                <Text
                  name={at('lastName')}
                  label={t('admissions.lastName')}
                  t={t}
                  sent={sent}
                  errors={errors}
                  required
                />
              </div>
              <div className="field-row">
                <Text
                  name={at('birthdate')}
                  label={t('admissions.birthdate')}
                  type="date"
                  t={t}
                  sent={sent}
                  errors={errors}
                  required
                />
                <Select
                  id={at('gender')}
                  name={at('gender')}
                  label={t('admissions.gender')}
                  options={applicantGenders.map((g) => option(g, t(`admissions.gender_${g}`)))}
                  empty=""
                  defaultValue={sent.text(at('gender'))}
                  error={errorFor(at('gender'))}
                />
              </div>
              <div className="field-row">
                <Select
                  id={at('grade')}
                  name={at('grade')}
                  label={`${t('admissions.grade')} ${t('admissions.requiredMark')}`}
                  options={grades.map((g) => option(g, t(`admissions.grade_${g as 'K'}`)))}
                  empty=""
                  defaultValue={sent.text(at('grade'))}
                  error={errorFor(at('grade'))}
                />
                <Select
                  id={at('schoolYear')}
                  name={at('schoolYear')}
                  label={`${t('admissions.schoolYear')} ${t('admissions.requiredMark')}`}
                  options={schoolYears.map((y) => option(y, y))}
                  empty=""
                  defaultValue={sent.text(
                    at('schoolYear'),
                    schoolYears.length === 1 ? schoolYears[0] : '',
                  )}
                  error={errorFor(at('schoolYear'))}
                />
              </div>
              <Text
                name={at('currentSchool')}
                label={t('admissions.currentSchool')}
                t={t}
                sent={sent}
                errors={errors}
              />
              <Text
                name={at('interests')}
                label={t('admissions.interests')}
                t={t}
                sent={sent}
                errors={errors}
              />
              {index > 0 && index === count - 1 ? (
                <p>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => {
                      setCount(count - 1);
                    }}
                  >
                    {t('admissions.removeStudent', { number: index + 1 })}
                  </button>
                </p>
              ) : null}
            </fieldset>
          );
        })}
        {count < maxApplicants ? (
          <p>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setCount(count + 1);
              }}
            >
              {t('admissions.addStudent')}
            </button>
          </p>
        ) : null}
      </section>
      <fieldset className="stack application-part">
        <legend>{t('admissions.heardFrom')}</legend>
        <Select
          id="heardFrom"
          name="heardFrom"
          label={t('admissions.heardFrom')}
          options={heardFromOptions.map((h) => option(h, t(`admissions.heard_${h}`)))}
          empty=""
          defaultValue={sent.text('heardFrom')}
          error={errorFor('heardFrom')}
        />
        <Text
          name="heardDetails"
          label={t('admissions.heardDetails')}
          t={t}
          sent={sent}
          errors={errors}
        />
      </fieldset>
      <TextArea
        id="notes"
        name="notes"
        label={t('admissions.notes')}
        rows={4}
        defaultValue={sent.text('notes')}
        error={errorFor('notes')}
      />
      {/* People never see this field; robots fill it in, and their form is quietly dropped. */}
      <div className="trap-field" aria-hidden="true">
        <label htmlFor="website">{t('admissions.trap')}</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="hint">{t('admissions.retention')}</p>
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            name="consent"
            defaultChecked={sent.checked('consent')}
            aria-invalid={errorFor('consent') ? true : undefined}
            aria-describedby={errorFor('consent') ? 'consent-error' : undefined}
          />{' '}
          {t('admissions.consent')} {t('admissions.requiredMark')}
        </label>
        <ErrorText id="consent" message={errorFor('consent')} />
      </div>
      <div>
        <Submit label={t('admissions.submit')} />
      </div>
    </form>
  );
}

/** Moves an application along (new, in review, accepted, declined) with the school's notes. */
export function ApplicationStatusForm({
  locale,
  applicationId,
  status,
  staffNotes,
}: {
  readonly locale: Locale;
  readonly applicationId: string;
  readonly status: string;
  readonly staffNotes: string | null;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(updateApplicationAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('admissions.col_status')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, applicationId }} />
      <FormAlert message={state.errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('admissions.updated')}
        </p>
      ) : null}
      <Select
        id="application-status"
        name="status"
        label={t('admissions.col_status')}
        options={applicationStatuses.map((s) => ({ id: s, name: t(`admissions.status_${s}`) }))}
        defaultValue={sent.text('status', status)}
        error={state.errors?.status}
      />
      <TextArea
        id="application-notes"
        name="staffNotes"
        label={t('admissions.staffNotes')}
        hint={t('admissions.staffNotesHint')}
        rows={4}
        defaultValue={sent.text('staffNotes', staffNotes ?? '')}
        error={state.errors?.staffNotes}
      />
      <div>
        <Submit label={t('admissions.update')} />
      </div>
    </form>
  );
}

/** Chooses a class for each child of an accepted application, then adds them to the rosters. */
export function EnrollForm({
  locale,
  applicationId,
  applicants,
  classes,
}: {
  readonly locale: Locale;
  readonly applicationId: string;
  /** The children's names, in the application's order. */
  readonly applicants: readonly string[];
  readonly classes: readonly Option[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(enrollApplicantAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('admissions.enrollHeading')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, applicationId }} />
      <FormAlert message={state.errors?.form} />
      <p className="hint">{t('admissions.enrollHint')}</p>
      {applicants.map((name, index) => (
        <Select
          key={index}
          id={`placement-${String(index)}`}
          name="placement"
          label={t('admissions.enrollClass', { name })}
          empty={t('admissions.dontEnroll')}
          options={classes}
        />
      ))}
      <div>
        <Submit label={t('admissions.enroll')} />
      </div>
    </form>
  );
}
