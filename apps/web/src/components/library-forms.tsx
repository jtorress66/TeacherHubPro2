'use client';

import { useActionState, useId } from 'react';
import { reportReasons, shareAudiences, type PersonalInfoFinding } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  copySharedAction,
  moderateShareAction,
  reportSharedAction,
  shareAction,
  type LibraryFormState,
} from '../app/_lib/library-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Hidden, Select, TextArea, type Option } from './form-fields.tsx';

const initial: LibraryFormState = {};

type Action = (state: LibraryFormState, data: FormData) => Promise<LibraryFormState>;

/** A one-click action (stop sharing, approve, show again): shows why it was refused, if it was. */
export function LibraryButton(props: {
  readonly action: Action;
  readonly values: Readonly<Record<string, string>>;
  readonly label: string;
  readonly tone?: 'danger';
}) {
  const [state, action] = useActionState(props.action, initial);
  const error = Object.values(state.errors ?? {})[0];
  return (
    <form action={action} className="library-button">
      <Hidden values={props.values} />
      <Submit label={props.label} {...(props.tone === undefined ? {} : { tone: props.tone })} />
      <FormAlert message={error} />
    </form>
  );
}

/** What the check found, so the teacher knows exactly what to remove. */
export function LibraryFindings(props: {
  readonly locale: Locale;
  readonly findings: readonly PersonalInfoFinding[];
  readonly editPath: string;
}) {
  const t = createTranslator(props.locale);
  if (props.findings.length === 0) return null;
  return (
    <div className="library-findings" role="alert" data-testid="library-findings">
      <h3>{t('skills.libraryFindingsTitle')}</h3>
      <p>{t('skills.libraryFindingsIntro')}</p>
      <ul>
        {props.findings.map((finding) => (
          <li key={`${finding.kind}:${finding.text}`}>
            {t(`skills.libraryFinding_${finding.kind}`, { text: finding.text })}
          </li>
        ))}
      </ul>
      <a className="button secondary" href={props.editPath}>
        {t('skills.libraryEditWork')}
      </a>
    </div>
  );
}

export interface ShareFormValues {
  readonly kind: string;
  readonly sourceId: string;
  readonly title: string;
  readonly summary: string | null;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: string;
  readonly audience: string;
}

/** Title, description, subject, grade, language, who sees it, and the teacher's confirmation. */
export function ShareForm(props: {
  readonly locale: Locale;
  readonly values: ShareFormValues;
  readonly subjects: readonly Option[];
  readonly grades: readonly Option[];
  readonly languages: readonly Option[];
  readonly editPath: string;
}) {
  const { locale, values } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(shareAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const own = ['title', 'summary', 'subject', 'grade', 'language', 'audience', 'confirmed'];
  const general = Object.entries(errors).find(([field]) => !own.includes(field))?.[1];
  const audience = sent.text('audience', values.audience) ?? 'school';
  return (
    <form
      action={action}
      className="card stack library-share-form"
      aria-labelledby="library-share-heading"
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale, kind: values.kind, sourceId: values.sourceId }} />
      <h2 id="library-share-heading">{t('skills.libraryShareFormTitle')}</h2>
      <FormAlert message={general} />
      <LibraryFindings locale={locale} findings={state.findings ?? []} editPath={props.editPath} />
      <Field
        id="share-title"
        name="title"
        label={t('skills.libraryShareName')}
        defaultValue={sent.text('title', values.title)}
        error={errors.title}
      />
      <TextArea
        id="share-summary"
        name="summary"
        label={t('skills.libraryShareSummary')}
        hint={t('skills.libraryShareSummaryHint')}
        defaultValue={sent.text('summary', values.summary)}
        error={errors.summary}
      />
      <div className="library-share-grid">
        <Select
          id="share-subject"
          name="subject"
          label={t('skills.librarySubject')}
          empty={t('skills.librarySubjectNone')}
          options={props.subjects}
          defaultValue={sent.text('subject', values.subject)}
          error={errors.subject}
        />
        <Select
          id="share-grade"
          name="grade"
          label={t('skills.libraryGrade')}
          empty={t('skills.libraryGradeNone')}
          options={props.grades}
          defaultValue={sent.text('grade', values.grade)}
          error={errors.grade}
        />
        <Select
          id="share-language"
          name="language"
          label={t('skills.libraryLanguage')}
          options={props.languages}
          defaultValue={sent.text('language', values.language)}
          error={errors.language}
        />
      </div>
      <fieldset className="library-audience">
        <legend>{t('skills.libraryShareAudience')}</legend>
        {shareAudiences.map((value) => (
          <label key={value} className="library-audience-option">
            <input
              type="radio"
              name="audience"
              value={value}
              defaultChecked={audience === value}
              aria-describedby={`share-audience-${value}-hint`}
            />
            <span>
              <strong>{t(`skills.libraryAudience_${value}`)}</strong>
              <span id={`share-audience-${value}-hint`} className="hint">
                {t(`skills.libraryAudienceHint_${value}`)}
              </span>
            </span>
          </label>
        ))}
        {errors.audience ? <p className="field-error">{errors.audience}</p> : null}
      </fieldset>
      <label className="checkbox library-confirm">
        <input
          type="checkbox"
          name="confirmed"
          value="yes"
          defaultChecked={sent.checked('confirmed')}
          aria-invalid={errors.confirmed ? true : undefined}
          aria-describedby={errors.confirmed ? 'share-confirmed-error' : undefined}
        />{' '}
        {t('skills.libraryShareConfirm')}
      </label>
      {errors.confirmed ? (
        <p id="share-confirmed-error" className="field-error">
          {errors.confirmed}
        </p>
      ) : null}
      <div className="form-actions">
        <Submit label={t('skills.libraryShareSubmit')} />
      </div>
    </form>
  );
}

/** "Make a copy": a project goes into one of the teacher's classes. */
export function CopyForm(props: {
  readonly locale: Locale;
  readonly shareId: string;
  readonly classes: readonly Option[] | null;
}) {
  const { locale, classes } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(copySharedAction, initial);
  const errors = state.errors ?? {};
  const general = Object.entries(errors).find(([field]) => field !== 'classId')?.[1];
  if (classes !== null && classes.length === 0) {
    return <p className="muted">{t('skills.libraryCopyNoClass')}</p>;
  }
  return (
    <form action={action} className="stack library-copy-form" noValidate>
      <Hidden values={{ locale, shareId: props.shareId }} />
      <FormAlert message={general} />
      {classes === null ? null : (
        <Select
          id="copy-class"
          name="classId"
          label={t('skills.libraryCopyClass')}
          options={classes}
          error={errors.classId}
        />
      )}
      <Submit label={t('skills.libraryCopy')} />
      <p className="hint">{t('skills.libraryCopyHint')}</p>
    </form>
  );
}

/** Report a problem with a share. */
export function ReportForm(props: { readonly locale: Locale; readonly shareId: string }) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(reportSharedAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const general = Object.entries(errors).find(([f]) => f !== 'reason' && f !== 'note')?.[1];
  return (
    <details className="library-report">
      <summary>{t('skills.libraryReportTitle')}</summary>
      <form action={action} className="stack" key={sent.key} noValidate>
        <Hidden values={{ locale, shareId: props.shareId }} />
        <FormAlert message={general} />
        <Select
          id="report-reason"
          name="reason"
          label={t('skills.libraryReportReason')}
          options={reportReasons.map((r) => ({
            id: r,
            name: t(`skills.libraryReportReason_${r}`),
          }))}
          defaultValue={sent.text('reason')}
          error={errors.reason}
        />
        <TextArea
          id="report-note"
          name="note"
          label={t('skills.libraryReportNote')}
          defaultValue={sent.text('note')}
          error={errors.note}
        />
        <Submit label={t('skills.libraryReportSubmit')} />
      </form>
    </details>
  );
}

/** Super admin: decline a share or take it down, with a reason the teacher sees. */
export function ModerateWithNote(props: {
  readonly locale: Locale;
  readonly shareId: string;
  readonly action: 'decline' | 'hide';
  readonly label: string;
  readonly noteLabel: string;
}) {
  const { locale } = props;
  const [state, action] = useActionState(moderateShareAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const general = Object.entries(errors).find(([field]) => field !== 'note')?.[1];
  // The same share can be listed twice (reports and all shares): each form needs its own id.
  const id = `moderate-${props.action}-${useId()}`;
  return (
    <form action={action} className="stack library-moderate" key={sent.key} noValidate>
      <Hidden values={{ locale, shareId: props.shareId, action: props.action }} />
      <FormAlert message={general} />
      <TextArea
        id={id}
        name="note"
        label={props.noteLabel}
        rows={2}
        defaultValue={sent.text('note')}
        error={errors.note}
      />
      <Submit label={props.label} tone="danger" />
    </form>
  );
}
