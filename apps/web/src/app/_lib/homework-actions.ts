'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { GameHomeworkId, GameId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { dueAtOf, homeworkProblem } from '../../server/homework-view.ts';
import { requireUser } from './auth.ts';
import { teacherTimeZone } from './time-zone.ts';

const text = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const gamePage = (locale: Locale, gameId: string) => `/${locale}/app/games/${gameId}`;
const progressPage = (locale: Locale, gameId: string, homeworkId: string) =>
  `${gamePage(locale, gameId)}/homework/${homeworkId}`;

/** Sets the game as homework, then shows the game page's homework section with what happened. */
export async function assignHomeworkAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const gameId = text(data, 'gameId');
  const dueAt = dueAtOf(data, await teacherTimeZone());
  const assigned = dueAt.ok
    ? await getAppContainer().assignGameHomework.execute({
        actor: user,
        gameId: gameId as GameId,
        dueAt: dueAt.value,
      })
    : dueAt;
  const page = gamePage(locale, gameId);
  revalidatePath(page);
  const query = assigned.ok
    ? 'homework=assigned'
    : `homeworkError=${homeworkProblem(assigned.error)}`;
  redirect(`${page}?${query}#homework-heading`);
}

/** The homework a button acts on, and the page to go back to afterwards. */
async function homeworkFrom(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const gameId = text(data, 'gameId');
  const homeworkId = text(data, 'homeworkId');
  const back =
    text(data, 'back') === 'progress'
      ? progressPage(locale, gameId, homeworkId)
      : `${gamePage(locale, gameId)}#homework-heading`;
  return {
    locale,
    gameId,
    back,
    input: { actor: user, homeworkId: homeworkId as GameHomeworkId },
  };
}

export async function closeHomeworkAction(data: FormData): Promise<void> {
  const { locale, gameId, back, input } = await homeworkFrom(data);
  await getAppContainer().closeGameHomework.execute(input);
  revalidatePath(gamePage(locale, gameId));
  redirect(back);
}

export async function reopenHomeworkAction(data: FormData): Promise<void> {
  const { locale, gameId, back, input } = await homeworkFrom(data);
  await getAppContainer().reopenGameHomework.execute(input);
  revalidatePath(gamePage(locale, gameId));
  redirect(back);
}

/** Deletes the homework (never the game or its plays), then returns to the game page. */
export async function deleteHomeworkAction(data: FormData): Promise<void> {
  const { locale, gameId, input } = await homeworkFrom(data);
  await getAppContainer().deleteGameHomework.execute(input);
  revalidatePath(gamePage(locale, gameId));
  redirect(`${gamePage(locale, gameId)}#homework-heading`);
}
