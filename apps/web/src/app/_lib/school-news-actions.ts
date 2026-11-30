'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { AnnouncementId, ClassId, SchoolEventId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface SchoolNewsFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  /** After a save: what was saved, so the page says so. */
  readonly saved?: 'posted' | 'emailing' | 'added';
  /** Changes after each save, so the form starts empty again. */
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

/** "school" posts to the whole school; anything else is a class's ID. */
const audienceOf = (data: FormData): ClassId | null => {
  const value = text(data, 'audience');
  return value === 'school' || value === '' ? null : (value as ClassId);
};

/** Posts an announcement, emailing the families when the box is ticked. */
export async function postAnnouncementAction(
  state: SchoolNewsFormState,
  data: FormData,
): Promise<SchoolNewsFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const posted = await getAppContainer().postAnnouncement.execute({
    actor: user,
    classId: audienceOf(data),
    title: text(data, 'title'),
    body: text(data, 'body'),
    emailFamilies: data.get('emailFamilies') === 'on',
  });
  if (!posted.ok) return rejectedForm(posted.error, locale, data);
  revalidatePath(`/${locale}/app/announcements`);
  return {
    saved: posted.value.emailFamilies ? 'emailing' : 'posted',
    version: (state.version ?? 0) + 1,
  };
}

/** Deletes a post, then shows the list again with a note. */
export async function deleteAnnouncementAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const deleted = await getAppContainer().deleteAnnouncement.execute({
    actor: user,
    announcementId: text(data, 'announcementId') as AnnouncementId,
  });
  revalidatePath(`/${locale}/app/announcements`);
  redirect(`/${locale}/app/announcements${deleted.ok ? '?deleted=1' : ''}`);
}

/** Adds a day or days to the school calendar. */
export async function addSchoolEventAction(
  state: SchoolNewsFormState,
  data: FormData,
): Promise<SchoolNewsFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const added = await getAppContainer().addSchoolEvent.execute({
    actor: user,
    details: {
      kind: text(data, 'kind'),
      title: text(data, 'title'),
      startDate: text(data, 'startDate'),
      endDate: text(data, 'endDate'),
      notes: text(data, 'notes'),
    },
  });
  if (!added.ok) return rejectedForm(added.error, locale, data);
  revalidatePath(`/${locale}/app/school-calendar`);
  return { saved: 'added', version: (state.version ?? 0) + 1 };
}

/** Takes an event off the school calendar, then shows the calendar again with a note. */
export async function deleteSchoolEventAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const deleted = await getAppContainer().deleteSchoolEvent.execute({
    actor: user,
    eventId: text(data, 'eventId') as SchoolEventId,
  });
  revalidatePath(`/${locale}/app/school-calendar`);
  redirect(`/${locale}/app/school-calendar${deleted.ok ? '?deleted=1' : ''}`);
}
