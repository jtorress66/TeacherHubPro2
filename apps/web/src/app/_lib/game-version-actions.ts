'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { GameId, GameVersionId, JobId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { formErrors, rejectedForm } from '../../server/error-messages.ts';
import { parseGameAdaptationForm } from '../../server/game-adaptation-form.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

const gamePage = (locale: Locale, gameId: string) => `/${locale}/app/games/${gameId}`;

/** Asks the AI for a game version written for the ticked areas; opens the page that waits for it. */
export async function requestGameAdaptationAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const gameId = text(data, 'gameId');
  const areas = data.getAll('supports').filter((value) => typeof value === 'string');
  if (areas.length === 0) {
    return { errors: { form: createTranslator(locale)('skills.versionsPickArea') } };
  }
  const job = await getAppContainer().requestGameAdaptation.execute({
    actor: user,
    gameId: gameId as GameId,
    areas,
  });
  if (!job.ok) {
    const errors = formErrors(job.error, locale);
    return { errors: { form: Object.values(errors)[0] ?? '' } };
  }
  redirect(`${gamePage(locale, gameId)}/versions/${job.value.id}`);
}

/** Saves the game version the teacher checked, for the students they chose (an approval). */
export async function approveGameAdaptationAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const gameId = text(data, 'gameId');
  const { text: wording, studentIds } = parseGameAdaptationForm(data);
  const saved = await getAppContainer().approveGameAdaptation.execute({
    actor: user,
    jobId: text(data, 'jobId') as JobId,
    text: wording,
    studentIds,
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  const page = gamePage(locale, gameId);
  revalidatePath(page);
  redirect(`${page}?versions=saved#versions-heading`);
}

/** Removes a game version; its students play the original again. */
export async function deleteGameVersionAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const gameId = text(data, 'gameId');
  await getAppContainer().deleteGameVersion.execute({
    actor: user,
    gameId: gameId as GameId,
    versionId: text(data, 'versionId') as GameVersionId,
  });
  const page = gamePage(locale, gameId);
  revalidatePath(page);
  redirect(`${page}?versions=deleted#versions-heading`);
}
