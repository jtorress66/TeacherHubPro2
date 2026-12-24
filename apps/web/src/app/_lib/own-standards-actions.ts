'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import {
  ownStandardsErrors,
  previewRows,
  standardWords,
  type PreviewRow,
} from '../../server/own-standards-view.ts';
import { requireUser } from './auth.ts';

export interface OwnStandardsState {
  readonly errors?: Readonly<Record<string, string>>;
  /** What the last check found, and the text it read: only that text can be saved. */
  readonly checked?: {
    readonly text: string;
    readonly rows: readonly PreviewRow[];
    readonly total: number;
    readonly standards: number;
    readonly problems: number;
  };
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** Checks the list, or saves it, by the button's `intent`. */
export async function ownStandardsAction(
  state: OwnStandardsState,
  data: FormData,
): Promise<OwnStandardsState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const list = text(data, 'text');
  if (text(data, 'intent') === 'save') {
    const saved = await app.saveSchoolStandards.execute({
      actor: user,
      name: text(data, 'name'),
      text: list,
      words: standardWords,
      allowed: data.get('allowed') === 'on',
    });
    if (!saved.ok) return { ...state, errors: ownStandardsErrors(saved.error, locale) };
    revalidatePath(`/${locale}/app`, 'layout');
    redirect(`/${locale}/app/standards/own?saved=1`);
  }
  const preview = await app.checkSchoolStandards.execute({
    actor: user,
    text: list,
    words: standardWords,
  });
  if (!preview.ok) return { errors: ownStandardsErrors(preview.error, locale) };
  const { rows, standards, problems } = preview.value;
  return {
    checked: {
      text: list,
      rows: previewRows(rows, locale),
      total: rows.length,
      standards,
      problems,
    },
  };
}

/** Removes the school's list, then says so. */
export async function removeOwnStandardsAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const removed = await getAppContainer().removeSchoolStandards.execute({ actor: user });
  revalidatePath(`/${locale}/app`, 'layout');
  redirect(`/${locale}/app/standards/own${removed.ok ? '?removed=1' : ''}`);
}
