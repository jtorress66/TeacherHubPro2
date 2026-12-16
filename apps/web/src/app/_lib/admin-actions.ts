'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { roles, type ClassId, type Role, type SchoolId, type UserId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { importErrorMessages } from '../../server/import-messages.ts';
import { record } from './activity.ts';
import { requireUser } from './auth.ts';

export interface AdminFormState {
  /** What the teacher sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  /** Bulk imports: one message per bad row. */
  readonly rowErrors?: readonly string[];
  /** A short success message to show. */
  readonly notice?: string;
  readonly count?: number;
  /** Changes after each success so the form can clear itself. */
  readonly version?: number;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const optional = (data: FormData, key: string): string | null => {
  const value = text(data, key);
  return value === '' ? null : value;
};

const roleOf = (data: FormData): Role => {
  const value = text(data, 'role');
  return (roles as readonly string[]).includes(value) ? (value as Role) : 'teacher';
};

/** The school a form names, or none (the actor's own). */
const schoolOf = (data: FormData): { schoolId?: SchoolId } => {
  const value = text(data, 'schoolId');
  return value === '' ? {} : { schoolId: value as SchoolId };
};

const next = (state: AdminFormState, extra: Partial<AdminFormState> = {}): AdminFormState => ({
  ...extra,
  version: (state.version ?? 0) + 1,
});

async function actorOf(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  return { locale, actor: user };
}

const schoolDetails = (data: FormData) => {
  const planFormat = optional(data, 'planFormat');
  return {
    name: text(data, 'name'),
    address: optional(data, 'address'),
    phone: optional(data, 'phone'),
    email: optional(data, 'email'),
    ...(planFormat === null ? {} : { planFormat }),
  };
};

export async function changeUserRoleAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const userId = text(data, 'userId');
  const changed = await getAppContainer().changeUserRole.execute({
    actor,
    userId: userId as UserId,
    role: roleOf(data),
    ...schoolOf(data),
  });
  if (!changed.ok) return rejectedForm(changed.error, locale, data);
  await record(actor, 'role_changed', userId, schoolOf(data).schoolId);
  revalidatePath(`/${locale}/app/admin`);
  return next(state, { notice: 'saved' });
}

export async function sendPasswordLinkAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const userId = text(data, 'userId');
  const sent = await getAppContainer().sendPasswordLink.execute({
    actor,
    userId: userId as UserId,
    ...schoolOf(data),
  });
  if (!sent.ok) return rejectedForm(sent.error, locale, data);
  await record(actor, 'password_link_sent', userId, schoolOf(data).schoolId);
  return next(state, { notice: 'sent' });
}

export async function transferClassesAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const moved = await getAppContainer().transferClasses.execute({
    actor,
    fromUserId: text(data, 'fromUserId') as UserId,
    toUserId: text(data, 'toUserId') as UserId,
    ...schoolOf(data),
  });
  if (!moved.ok) return rejectedForm(moved.error, locale, data);
  revalidatePath(`/${locale}/app/admin`);
  return next(state, { count: moved.value });
}

export async function createSchoolAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const created = await getAppContainer().createSchool.execute({
    actor,
    details: schoolDetails(data),
  });
  if (!created.ok) return rejectedForm(created.error, locale, data);
  redirect(`/${locale}/app/super-admin/schools/${created.value.id}`);
}

export async function updateSchoolAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const updated = await getAppContainer().updateSchool.execute({
    actor,
    schoolId,
    details: schoolDetails(data),
  });
  if (!updated.ok) return rejectedForm(updated.error, locale, data);
  await record(actor, 'school_updated', schoolId, schoolId);
  revalidatePath(`/${locale}/app/super-admin/schools/${schoolId}`);
  return next(state, { notice: 'saved' });
}

export async function deleteSchoolAction(
  _state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const deleted = await getAppContainer().deleteSchool.execute({
    actor,
    schoolId: text(data, 'schoolId') as SchoolId,
  });
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  redirect(`/${locale}/app/super-admin/schools`);
}

/** A super admin gives a school more free trial days. */
export async function extendTrialAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const extended = await getAppContainer().extendSchoolTrial.execute({
    actor,
    schoolId,
    days: Number(text(data, 'days')),
  });
  if (!extended.ok) return rejectedForm(extended.error, locale, data);
  revalidatePath(`/${locale}/app/super-admin/schools/${schoolId}`);
  return next(state, { notice: 'trialExtended' });
}

/** The owner ends a school's running trial at once; more trial days undo it. */
export async function endTrialAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const ended = await getAppContainer().endSchoolTrial.execute({ actor, schoolId });
  if (!ended.ok) return rejectedForm(ended.error, locale, data);
  revalidatePath(`/${locale}/app/super-admin/schools/${schoolId}`);
  return next(state, { notice: 'trialEndedNow' });
}

/** The owner turns the TeacherHubPro 2.0 preview on or off for a school. */
export async function schoolPreviewAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const changed = await getAppContainer().setSchoolPreview.execute({
    actor,
    schoolId,
    on: text(data, 'on') === 'true',
  });
  if (!changed.ok) return rejectedForm(changed.error, locale, data);
  revalidatePath(`/${locale}/app/super-admin/schools/${schoolId}`);
  return next(state, { notice: 'saved' });
}

/** The owner deletes a school whose trial or plan has ended, with all its data, at once. */
export async function eraseSchoolAction(
  _state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const erased = await getAppContainer().eraseEndedSchool.execute({
    actor,
    schoolId: text(data, 'schoolId') as SchoolId,
    typedName: text(data, 'schoolName'),
  });
  if (!erased.ok) return rejectedForm(erased.error, locale, data);
  redirect(`/${locale}/app/super-admin/schools?erased=1`);
}

export async function createUserAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const created = await getAppContainer().createUser.execute({
    actor,
    schoolId,
    details: {
      name: text(data, 'name'),
      email: text(data, 'email'),
      role: roleOf(data),
      language: text(data, 'language'),
    },
  });
  if (!created.ok) return rejectedForm(created.error, locale, data);
  revalidatePath(`/${locale}/app/super-admin/schools/${schoolId}`);
  return next(state, { notice: created.value.email });
}

export async function updateUserAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const updated = await getAppContainer().updateUser.execute({
    actor,
    schoolId: text(data, 'currentSchoolId') as SchoolId,
    userId: text(data, 'userId') as UserId,
    details: {
      name: text(data, 'name'),
      email: text(data, 'email'),
      role: roleOf(data),
      schoolId: text(data, 'schoolId') as SchoolId,
    },
  });
  if (!updated.ok) return rejectedForm(updated.error, locale, data);
  redirect(
    `/${locale}/app/super-admin/schools/${updated.value.schoolId}/users/${updated.value.id}?saved=1`,
  );
}

export async function deleteUserAction(
  _state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const deleted = await getAppContainer().deleteUser.execute({
    actor,
    schoolId,
    userId: text(data, 'userId') as UserId,
  });
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  redirect(`/${locale}/app/super-admin/schools/${schoolId}`);
}

async function csvOf(data: FormData): Promise<string> {
  const file = data.get('file');
  return file instanceof File ? file.text() : '';
}

export async function importTeachersAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const schoolId = text(data, 'schoolId') as SchoolId;
  const imported = await getAppContainer().importTeachers.execute({
    actor,
    schoolId,
    csv: await csvOf(data),
  });
  if (!imported.ok)
    return {
      rowErrors: importErrorMessages(imported.error, locale),
      values: submittedValues(data),
    };
  await record(actor, 'teachers_imported', schoolId, schoolId);
  return next(state, { count: imported.value.imported });
}

export async function importSchoolStudentsAction(
  state: AdminFormState,
  data: FormData,
): Promise<AdminFormState> {
  const { locale, actor } = await actorOf(data);
  const [schoolId, classId] = text(data, 'classRef').split('/');
  const imported = await getAppContainer().importSchoolStudents.execute({
    actor,
    schoolId: (schoolId ?? '') as SchoolId,
    classId: (classId ?? '') as ClassId,
    csv: await csvOf(data),
  });
  if (!imported.ok)
    return {
      rowErrors: importErrorMessages(imported.error, locale),
      values: submittedValues(data),
    };
  await record(actor, 'students_imported', classId, (schoolId ?? '') as SchoolId);
  return next(state, { count: imported.value.imported });
}
