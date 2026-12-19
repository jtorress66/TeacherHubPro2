'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminShareActions, type AdminShareAction, type UseCaseError } from '@thp/application';
import {
  isSharedKind,
  type ClassId,
  type PersonalInfoFinding,
  type SharedResourceId,
} from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { copyPath } from '../../server/library-view.ts';
import { requireUser } from './auth.ts';
import { teacherTimeZone } from './time-zone.ts';

export interface LibraryFormState {
  /** What was sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  /** Student names and contact details that kept the work from being shared. */
  readonly findings?: readonly PersonalInfoFinding[];
}

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

async function caller(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  return { locale, actor: user, library: `/${locale}/app/library` };
}

function go(path: string): never {
  revalidatePath(path.split('?')[0] ?? path);
  redirect(path);
}

/** A refusal on the form; "confirmed" is said in the library's own words. */
function refused(error: UseCaseError, locale: Locale, data: FormData): LibraryFormState {
  const form = rejectedForm(error, locale, data);
  if (!('field' in error) || error.field !== 'confirmed') return form;
  return {
    ...form,
    errors: { confirmed: createTranslator(locale)('skills.libraryConfirmNeeded') },
  };
}

/** Shares the teacher's own plan, game, rubric or project (or shares it again). */
export async function shareAction(
  _state: LibraryFormState,
  data: FormData,
): Promise<LibraryFormState> {
  const { locale, actor, library } = await caller(data);
  const kind = text(data, 'kind');
  if (!isSharedKind(kind)) return refused({ code: 'not_found' }, locale, data);
  const shared = await getAppContainer().shareResource.execute({
    actor,
    kind,
    sourceId: text(data, 'sourceId'),
    details: {
      title: text(data, 'title'),
      summary: text(data, 'summary'),
      subject: text(data, 'subject'),
      grade: text(data, 'grade'),
      language: text(data, 'language'),
      audience: text(data, 'audience'),
      confirmed: text(data, 'confirmed') === 'yes',
    },
  });
  if (!shared.ok) return refused(shared.error, locale, data);
  if (shared.value.status === 'blocked') {
    return { values: submittedValues(data), findings: shared.value.findings };
  }
  const done = shared.value.resource.status === 'pending' ? 'pending' : 'shared';
  go(`${library}?tab=mine&done=${done}`);
}

/** The author stops sharing; copies already made stay with the teachers who made them. */
export async function stopSharingAction(
  _state: LibraryFormState,
  data: FormData,
): Promise<LibraryFormState> {
  const { locale, actor, library } = await caller(data);
  const stopped = await getAppContainer().stopSharing.execute({
    actor,
    id: text(data, 'shareId') as SharedResourceId,
  });
  if (!stopped.ok) return refused(stopped.error, locale, data);
  go(`${library}?tab=mine&done=stopped`);
}

/** Makes the teacher their own copy and opens it for editing. */
export async function copySharedAction(
  _state: LibraryFormState,
  data: FormData,
): Promise<LibraryFormState> {
  const { locale, actor } = await caller(data);
  const classId = text(data, 'classId');
  const made = await getAppContainer().copySharedResource.execute({
    actor,
    id: text(data, 'shareId') as SharedResourceId,
    classId: classId === '' ? null : (classId as ClassId),
    timeZone: await teacherTimeZone(),
  });
  if (!made.ok) return refused(made.error, locale, data);
  go(copyPath(locale, made.value, classId === '' ? null : classId));
}

/** Tells the owner a share has a problem. */
export async function reportSharedAction(
  _state: LibraryFormState,
  data: FormData,
): Promise<LibraryFormState> {
  const { locale, actor, library } = await caller(data);
  const id = text(data, 'shareId');
  const reported = await getAppContainer().reportSharedResource.execute({
    actor,
    id: id as SharedResourceId,
    reason: text(data, 'reason'),
    note: text(data, 'note'),
  });
  if (!reported.ok) return refused(reported.error, locale, data);
  go(`${library}/${encodeURIComponent(id)}?done=reported`);
}

const isAdminAction = (value: string): value is AdminShareAction =>
  (adminShareActions as readonly string[]).includes(value);

/** Super admin: approve, decline, hide, show again, or dismiss a share's reports. */
export async function moderateShareAction(
  _state: LibraryFormState,
  data: FormData,
): Promise<LibraryFormState> {
  const { locale, actor } = await caller(data);
  const action = text(data, 'action');
  if (!isAdminAction(action)) return refused({ code: 'not_found' }, locale, data);
  const changed = await getAppContainer().moderateShare.execute({
    actor,
    id: text(data, 'shareId') as SharedResourceId,
    action,
    note: text(data, 'note'),
  });
  if (!changed.ok) return refused(changed.error, locale, data);
  go(`/${locale}/app/super-admin/library?done=${action}`);
}
