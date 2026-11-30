'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId, ReturnedFormId, SchoolDocumentId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface DocumentFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** Changes after each save, so the form (and its file field) starts empty again. */
  readonly version?: number;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const fileOf = (data: FormData): File | null => {
  const value = data.get('file');
  return value instanceof File && value.size > 0 ? value : null;
};

/** The file's error, in words the person reads; null when the error is about something else. */
function fileError(error: unknown, message: string): Readonly<Record<string, string>> | null {
  return typeof error === 'object' && error !== null && 'field' in error && error.field === 'file'
    ? { file: message }
    : null;
}

/** Posts a document for the whole school ("school") or one class. */
export async function postDocumentAction(
  state: DocumentFormState,
  data: FormData,
): Promise<DocumentFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const file = fileOf(data);
  if (file === null)
    return { errors: { file: t('documents.fileKinds') }, values: submittedValues(data) };
  const audience = text(data, 'audience');
  const posted = await getAppContainer().postSchoolDocument.execute({
    actor: user,
    classId: audience === 'school' || audience === '' ? null : (audience as ClassId),
    title: text(data, 'title'),
    fileName: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
    mustReturn: data.get('mustReturn') === 'on',
  });
  if (!posted.ok) {
    const errors = fileError(posted.error, t('documents.fileKinds'));
    return errors === null
      ? rejectedForm(posted.error, locale, data)
      : { errors, values: submittedValues(data) };
  }
  revalidatePath(`/${locale}/app/documents`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** Deletes a document with its returns, then shows the list with a note. */
export async function deleteDocumentAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const deleted = await getAppContainer().deleteSchoolDocument.execute({
    actor: user,
    documentId: text(data, 'documentId') as SchoolDocumentId,
  });
  revalidatePath(`/${locale}/app/documents`);
  redirect(`/${locale}/app/documents${deleted.ok ? '?deleted=1' : ''}`);
}

/** Approves a return, or asks the family for changes with a note. */
export async function reviewReturnAction(
  state: DocumentFormState,
  data: FormData,
): Promise<DocumentFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const decision = text(data, 'decision') === 'approved' ? 'approved' : 'changes_requested';
  const reviewed = await getAppContainer().reviewReturnedForm.execute({
    actor: user,
    returnId: text(data, 'returnId') as ReturnedFormId,
    decision,
    note: text(data, 'note'),
  });
  if (!reviewed.ok) return rejectedForm(reviewed.error, locale, data);
  revalidatePath(`/${locale}/app/documents/${text(data, 'documentId')}`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** A family sends back a form from their portal. */
export async function uploadReturnAction(
  state: DocumentFormState,
  data: FormData,
): Promise<DocumentFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const file = fileOf(data);
  if (file === null) return { errors: { file: t('documents.portalFileKinds') } };
  const token = text(data, 'token');
  const sent = await getAppContainer().uploadReturnedForm.execute({
    token,
    documentId: text(data, 'documentId') as SchoolDocumentId,
    fileName: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
  });
  if (!sent.ok) {
    const { error } = sent;
    if ('code' in error && error.code === 'rate_limited') {
      return { errors: { file: t('documents.portalTooMany') } };
    }
    return {
      errors: fileError(error, t('documents.portalFileKinds')) ?? { file: t('family.notFound') },
    };
  }
  revalidatePath(`/${locale}/p/${token}`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}
