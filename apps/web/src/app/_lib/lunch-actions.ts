'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface LunchFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** Changes after each save, so a file field starts empty again. */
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

const pagePath = (locale: Locale, monday: string) => `/${locale}/app/lunch-menu?week=${monday}`;

/** Saves Monday to Friday of the week shown; fields are `date-0`, `menu-0` … `allergyNotes-4`. */
export async function saveLunchWeekAction(
  state: LunchFormState,
  data: FormData,
): Promise<LunchFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const monday = text(data, 'monday');
  const days = [0, 1, 2, 3, 4].map((index) => ({
    date: text(data, `date-${String(index)}`),
    menu: text(data, `menu-${String(index)}`),
    allergyNotes: text(data, `allergyNotes-${String(index)}`),
  }));
  const saved = await getAppContainer().saveLunchWeek.execute({ actor: user, monday, days });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(`/${locale}/app/lunch-menu`);
  return { saved: true, values: submittedValues(data), version: (state.version ?? 0) + 1 };
}

/** Fills the week shown with last week's lunches, then shows it with a note. */
export async function copyLastLunchWeekAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const monday = text(data, 'monday');
  const copied = await getAppContainer().copyLastLunchWeek.execute({ actor: user, monday });
  revalidatePath(`/${locale}/app/lunch-menu`);
  const note = copied.ok ? `&copied=${String(copied.value.length)}` : '';
  redirect(`${pagePath(locale, monday)}${note}`);
}

/** Uploads the school's menu PDF, replacing the one it had. */
export async function uploadLunchPdfAction(
  state: LunchFormState,
  data: FormData,
): Promise<LunchFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const file = data.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { errors: { file: t('lunchMenu.pdfOnly') } };
  }
  const uploaded = await getAppContainer().uploadLunchMenuPdf.execute({
    actor: user,
    fileName: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
  });
  if (!uploaded.ok) {
    const { error } = uploaded;
    if ('field' in error && error.field === 'file') {
      return { errors: { file: t('lunchMenu.pdfOnly') } };
    }
    return rejectedForm(error, locale, data);
  }
  revalidatePath(`/${locale}/app/lunch-menu`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** Removes the school's menu PDF, then shows the page again with a note. */
export async function removeLunchPdfAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const removed = await getAppContainer().removeLunchMenuPdf.execute({ actor: user });
  revalidatePath(`/${locale}/app/lunch-menu`);
  const note = removed.ok ? '&removed=1' : '';
  redirect(`${pagePath(locale, text(data, 'monday'))}${note}`);
}
