'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ClassId, LessonSessionId, PresentationId } from '@thp/domain';
import type { LessonJoin, LessonLobby, LiveLobby } from '@thp/application';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { messageFor, rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import { callerAddress, throttle } from './limits.ts';
import type { LiveFormState } from './live-actions.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

/** Shows a presentation live to a class and opens the teacher's lesson screen. */
export async function startLessonAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const session = await getAppContainer().startLessonSession.execute({
    actor: user,
    presentationId: text(data, 'presentationId') as PresentationId,
    classId: text(data, 'classId') as ClassId,
  });
  if (!session.ok) return rejectedForm(session.error, locale, data);
  redirect(`/${locale}/app/lessons/${session.value.id}`);
}

/** Deletes a past lesson and every answer in it, then goes back to its presentation. */
export async function deleteLessonAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  await getAppContainer().deleteLessonSession.execute({
    actor: user,
    sessionId: text(data, 'sessionId') as LessonSessionId,
  });
  const presentationId = text(data, 'presentationId');
  redirect(
    presentationId === ''
      ? `/${locale}/app/presentations`
      : `/${locale}/app/presentations/${presentationId}#live-lessons`,
  );
}

/** Asks the AI what the class misunderstood in a finished lesson; opens the page that waits. */
export async function requestMisconceptionsAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const sessionId = text(data, 'sessionId') as LessonSessionId;
  const job = await getAppContainer().requestLessonMisconceptions.execute({
    actor: user,
    sessionId,
  });
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(`/${locale}/app/lessons/${sessionId}/misconceptions/${job.value.id}`);
}

// Students: the PIN on the board finds a live game or a live lesson, whichever has it.

export type PinReply =
  | { readonly ok: true; readonly kind: 'game'; readonly lobby: LiveLobby }
  | { readonly ok: true; readonly kind: 'lesson'; readonly lobby: LessonLobby }
  /** `closed`: the school's trial or plan has ended, rather than a wrong PIN. */
  | { readonly ok: false; readonly closed?: boolean };

const pin = z
  .string()
  .trim()
  .regex(/^\d{6}$/u);

export async function findByPinAction(input: { readonly pin: string }): Promise<PinReply> {
  const parsed = pin.safeParse(input.pin);
  if (!parsed.success) return { ok: false };
  const app = getAppContainer();
  const game = await app.findLiveSessionByPin.execute({ pin: parsed.data });
  if (game.ok) return { ok: true, kind: 'game', lobby: game.value };
  const lesson = await app.findLessonByPin.execute({ pin: parsed.data });
  if (lesson.ok) return { ok: true, kind: 'lesson', lobby: lesson.value };
  const closed = game.error.code === 'plan_ended' || lesson.error.code === 'plan_ended';
  return closed ? { ok: false, closed: true } : { ok: false };
}

export type LessonJoinReply =
  | { readonly ok: true; readonly join: LessonJoin }
  | { readonly ok: false; readonly message: string };

const joinInput = z.object({
  pin,
  studentId: z.string().min(1).max(200),
  reconnectToken: z.string().max(200).optional(),
});

export async function joinLessonAction(
  locale: Locale,
  input: z.input<typeof joinInput>,
): Promise<LessonJoinReply> {
  const parsed = joinInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: messageFor({ code: 'not_found' }, locale) };
  const limited = await throttle([['liveJoin', await callerAddress()]]);
  if (limited !== null) return { ok: false, message: messageFor(limited, locale) };
  const { reconnectToken, ...rest } = parsed.data;
  const join = await getAppContainer().joinLessonSession.execute({
    ...rest,
    ...(reconnectToken === undefined ? {} : { reconnectToken }),
  });
  return join.ok
    ? { ok: true, join: join.value }
    : { ok: false, message: messageFor(join.error, locale) };
}
