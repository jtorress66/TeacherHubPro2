'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  postDocumentAction,
  reviewReturnAction,
  uploadReturnAction,
  type DocumentFormState,
} from '../app/_lib/document-actions.ts';
import { prefill } from '../server/form-values.ts';
import { ErrorText, Hidden, Select, type Option } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: DocumentFormState = {};

/** Posts a document for the whole school (whoever runs it) or one of the person's classes. */
export function DocumentPostForm({
  locale,
  canPostToSchool,
  classes,
}: {
  readonly locale: Locale;
  readonly canPostToSchool: boolean;
  readonly classes: readonly Option[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(postDocumentAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const audiences: Option[] = [
    ...(canPostToSchool ? [{ id: 'school', name: t('documents.wholeSchool') }] : []),
    ...classes,
  ];
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('documents.newDocument')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('documents.posted')}
        </p>
      ) : null}
      <Select
        id="document-audience"
        name="audience"
        label={t('documents.audience')}
        options={audiences}
        defaultValue={sent.text('audience', audiences[0]?.id)}
        error={errors?.classId}
      />
      <Field
        id="document-title"
        name="title"
        label={t('documents.title')}
        defaultValue={sent.text('title')}
        error={errors?.title}
      />
      <div className="field">
        <label htmlFor="document-file">{t('documents.file')}</label>
        <input
          id="document-file"
          name="file"
          type="file"
          accept=".pdf,.docx,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          aria-invalid={errors?.file ? true : undefined}
          aria-describedby={errors?.file ? 'document-file-error' : 'document-file-hint'}
        />
        {errors?.file ? null : (
          <p id="document-file-hint" className="hint">
            {t('documents.fileHint')}
          </p>
        )}
        <ErrorText id="document-file" message={errors?.file} />
      </div>
      <div>
        <label className="checkbox">
          <input
            type="checkbox"
            name="mustReturn"
            aria-describedby="document-return-hint"
            defaultChecked={sent.checked('mustReturn')}
          />{' '}
          {t('documents.mustReturn')}
        </label>
        <p id="document-return-hint" className="hint">
          {t('documents.mustReturnHint')}
        </p>
      </div>
      <div>
        <Submit label={t('documents.post')} />
      </div>
    </form>
  );
}

/** Approves a family's return, or asks for changes with a note they will read. */
export function ReviewForm({
  locale,
  documentId,
  returnId,
  studentName,
}: {
  readonly locale: Locale;
  readonly documentId: string;
  readonly returnId: string;
  readonly studentName: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(reviewReturnAction, initial);
  const errors = state.errors;
  const noteId = `note-${returnId}`;
  return (
    <form
      action={action}
      className="review-form"
      noValidate
      aria-label={`${t('documents.col_status')}: ${studentName}`}
      key={String(state.version ?? 0)}
    >
      <Hidden values={{ locale, documentId, returnId }} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('documents.reviewed')}
        </p>
      ) : null}
      <div className="field">
        <label htmlFor={noteId}>{t('documents.note')}</label>
        <input
          id={noteId}
          name="note"
          aria-invalid={errors?.note ? true : undefined}
          aria-describedby={errors?.note ? `${noteId}-error` : undefined}
        />
        <ErrorText id={noteId} message={errors?.note ?? errors?.form} />
      </div>
      <p className="actions">
        <button type="submit" name="decision" value="approved" className="button">
          {t('documents.approve')}
        </button>
        <button
          type="submit"
          name="decision"
          value="changes_requested"
          className="button secondary"
        >
          {t('documents.askChanges')}
        </button>
      </p>
    </form>
  );
}

/** A family sends back one document from their portal: a PDF or a photo. */
export function ReturnUploadForm({
  locale,
  token,
  documentId,
  title,
}: {
  readonly locale: Locale;
  readonly token: string;
  readonly documentId: string;
  readonly title: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(uploadReturnAction, initial);
  const errors = state.errors;
  const fileId = `return-${documentId}`;
  return (
    <form
      action={action}
      className="stack no-print"
      noValidate
      aria-label={t('documents.portalUploadLabel', { title })}
      key={String(state.version ?? 0)}
    >
      <Hidden values={{ locale, token, documentId }} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('documents.portalSent')}
        </p>
      ) : null}
      <div className="field">
        <label htmlFor={fileId}>{t('documents.portalUploadLabel', { title })}</label>
        <input
          id={fileId}
          name="file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          aria-invalid={errors?.file ? true : undefined}
          aria-describedby={errors?.file ? `${fileId}-error` : `${fileId}-hint`}
        />
        {errors?.file ? null : (
          <p id={`${fileId}-hint`} className="hint">
            {t('documents.portalUploadHint')}
          </p>
        )}
        <ErrorText id={fileId} message={errors?.file} />
      </div>
      <div>
        <Submit label={t('documents.portalUpload')} />
      </div>
    </form>
  );
}
