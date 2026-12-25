'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { UseCaseError } from '@thp/application';
import type { ClassId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { scheduleFrom, scheduleHref } from '../../server/curriculum-map-view.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';
import { teacherTimeZone } from './time-zone.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

const choiceOf = (data: FormData) => ({
  standardsList: text(data, 'standardsList'),
  subject: text(data, 'subject'),
  grade: text(data, 'grade'),
  course: text(data, 'standardsCourse'),
});

/** A refused choice, saying so in words where the list has nothing for that subject and grade. */
function refusedChoice(error: UseCaseError, locale: Locale, data: FormData): LiveFormState {
  const refused = rejectedForm(error, locale, data);
  const noStandards = 'field' in error && error.field === 'subject' && error.code === 'not_allowed';
  return noStandards
    ? { ...refused, errors: { subject: createTranslator(locale)('standards.mapNoStandards') } }
    : refused;
}

async function classOf(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  return {
    locale,
    path: `/${locale}/app/classes/${classId}/curriculum-map`,
    ref: { actor: user, classId },
  };
}

/** Chooses which standards the class's map follows; a refused form keeps what was sent. */
export async function chooseClassMapAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const { locale, path, ref } = await classOf(data);
  const chosen = await getAppContainer().chooseClassMap.execute({
    ...ref,
    choice: choiceOf(data),
  });
  if (!chosen.ok) return refusedChoice(chosen.error, locale, data);
  revalidatePath(path);
  redirect(path);
}

/** Marks a standard as taught today, or takes it back; the page stays where it is. */
export async function markStandardTaughtAction(data: FormData): Promise<void> {
  const { path, ref } = await classOf(data);
  await getAppContainer().markStandardTaught.execute({
    ...ref,
    code: text(data, 'code'),
    taught: text(data, 'taught') === 'yes',
    timeZone: await teacherTimeZone(),
  });
  revalidatePath(path);
}

/** Chooses an earlier standard to review before one on the map, or takes it back. */
export async function chooseEarlierSkillAction(data: FormData): Promise<void> {
  const { path, ref } = await classOf(data);
  await getAppContainer().chooseEarlierSkill.execute({
    ...ref,
    code: text(data, 'code'),
    earlier: text(data, 'earlier'),
    chosen: text(data, 'chosen') === 'yes',
  });
  revalidatePath(path);
}

/** Opens the schedule of a list, subject and grade. */
export async function openScheduleAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getStandardsSchedule.execute({
    actor: user,
    choice: choiceOf(data),
  });
  if (!found.ok) return refusedChoice(found.error, locale, data);
  redirect(scheduleHref(locale, found.value.basis));
}

/** Saves the month of every standard of one schedule. */
export async function saveScheduleAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const months: Record<string, string> = {};
  for (const [name, value] of data.entries()) {
    if (name.startsWith('month:') && typeof value === 'string') {
      months[name.slice('month:'.length)] = value;
    }
  }
  const choice = choiceOf(data);
  const saved = await getAppContainer().saveStandardsSchedule.execute({
    actor: user,
    choice,
    firstMonth: text(data, 'firstMonth'),
    months,
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(`/${locale}/app/school/curriculum-map`);
  redirect(`${scheduleHref(locale, choice, scheduleFrom({ from: text(data, 'from') }))}&saved=1`);
}
