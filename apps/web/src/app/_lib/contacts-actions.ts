'use server';

import { revalidatePath } from 'next/cache';
import type { StudentId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { contactsFormFrom } from '../../server/contacts-form.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface ContactsFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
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

/** Saves a student's guardians and emergency contacts. */
export async function saveStudentContactsAction(
  state: ContactsFormState,
  data: FormData,
): Promise<ContactsFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const saved = await getAppContainer().saveStudentContacts.execute({
    actor: user,
    studentId: text(data, 'studentId') as StudentId,
    form: contactsFormFrom(data),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(`/${locale}/app/classes/${text(data, 'classId')}`, 'layout');
  return { saved: true, values: submittedValues(data), version: (state.version ?? 0) + 1 };
}
