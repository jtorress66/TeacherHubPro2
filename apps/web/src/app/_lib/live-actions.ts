'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ClassId, GameId, LiveSessionId } from '@thp/domain';
import type { ClassLiveJoin, GameRound, LiveJoin, RoundResult } from '@thp/application';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { callerAddress, throttle } from './limits.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { getAppContainer } from '../../container.ts';
import {
  practiceOf,
  roundFinishInput,
  roundStartInput,
  withoutPractice,
} from '../../server/round-input.ts';
import { messageFor, rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';

export interface LiveFormState {
  /** What the teacher sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const livePath = (locale: Locale) => `/${locale}/app/live`;

/** Opens a live or self-paced session and goes to its host screen. */
export async function startLiveSessionAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const mode = text(data, 'mode');
  const seconds = text(data, 'questionSeconds');
  const teams = text(data, 'teamCount');
  const session = await getAppContainer().startLiveSession.execute({
    actor: user,
    gameId: text(data, 'gameId') as GameId,
    classId: text(data, 'classId') as ClassId,
    kind: text(data, 'kind'),
    ...(mode === '' ? {} : { mode }),
    ...(seconds === '' ? {} : { questionSeconds: Number(seconds) }),
    ...(teams === '' ? {} : { teamCount: Number(teams) }),
  });
  if (!session.ok) return rejectedForm(session.error, locale, data);
  redirect(`${livePath(locale)}/${session.value.id}`);
}

export async function deleteLiveSessionAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  await getAppContainer().deleteLiveSession.execute({
    actor: user,
    sessionId: text(data, 'sessionId') as LiveSessionId,
  });
  redirect(livePath(locale));
}

// Students: no account. A PIN finds the session; tapping a name joins it; the ticket that comes
// back is the only key for the rest.

export type JoinReply =
  { readonly ok: true; readonly join: LiveJoin } | { readonly ok: false; readonly message: string };

const pin = z
  .string()
  .trim()
  .regex(/^\d{6}$/u);

const joinInput = z.object({
  pin,
  studentId: z.string().min(1).max(200),
  reconnectToken: z.string().max(200).optional(),
});

export async function joinLiveAction(
  locale: Locale,
  input: z.input<typeof joinInput>,
): Promise<JoinReply> {
  const parsed = joinInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: messageFor({ code: 'not_found' }, locale) };
  const limited = await throttle([['liveJoin', await callerAddress()]]);
  if (limited !== null) return { ok: false, message: messageFor(limited, locale) };
  const { reconnectToken, ...rest } = parsed.data;
  const join = await getAppContainer().joinLiveSession.execute({
    ...rest,
    ...(reconnectToken === undefined ? {} : { reconnectToken }),
  });
  return join.ok
    ? { ok: true, join: join.value }
    : { ok: false, message: messageFor(join.error, locale) };
}

export type ClassLiveReply =
  | { readonly ok: true; readonly join: ClassLiveJoin }
  | { readonly ok: false; readonly message: string };

/** Joins what the class is doing live from the student's own link: the link says who they are. */
export async function joinClassLiveAction(locale: Locale, token: string): Promise<ClassLiveReply> {
  const parsed = z.string().min(1).max(200).safeParse(token);
  const nothing = { ok: false, message: createTranslator(locale)('play.noneLive') } as const;
  if (!parsed.success) return nothing;
  const limited = await throttle([['liveJoin', await callerAddress()]]);
  if (limited !== null) return { ok: false, message: messageFor(limited, locale) };
  const join = await getAppContainer().joinClassLive.execute({ token: parsed.data });
  if (join.ok) return { ok: true, join: join.value };
  return join.error.code === 'not_found'
    ? nothing
    : { ok: false, message: messageFor(join.error, locale) };
}

export type SelfPacedRoundReply =
  { readonly ok: true; readonly round: GameRound } | { readonly ok: false };
export type SelfPacedFinishReply =
  { readonly ok: true; readonly result: RoundResult } | { readonly ok: false };

const roundInput = roundStartInput;
const finishInput = roundFinishInput;

async function actorOf(ticket: string) {
  const actor = await getAppContainer().verifyLiveTicket.execute({ ticket });
  return actor.ok ? actor.value : null;
}

/** A round of a self-paced session's game for the player holding the ticket. */
export async function startSelfPacedRoundAction(
  ticket: string,
  input: z.input<typeof roundInput>,
): Promise<SelfPacedRoundReply> {
  const parsed = roundInput.safeParse(input);
  const actor = parsed.success ? await actorOf(ticket) : null;
  if (!parsed.success || actor === null) return { ok: false };
  const { mode } = parsed.data;
  const round = await getAppContainer().startSelfPacedRound.execute({
    actor,
    ...(mode === undefined ? {} : { mode }),
    ...practiceOf(parsed.data),
  });
  return round.ok ? { ok: true, round: round.value } : { ok: false };
}

export async function finishSelfPacedRoundAction(
  ticket: string,
  input: z.input<typeof finishInput>,
): Promise<SelfPacedFinishReply> {
  const parsed = finishInput.safeParse(input);
  const actor = parsed.success ? await actorOf(ticket) : null;
  if (!parsed.success || actor === null) return { ok: false };
  const result = await getAppContainer().finishSelfPacedRound.execute({
    actor,
    ...withoutPractice(parsed.data),
    ...practiceOf(parsed.data),
  });
  return result.ok ? { ok: true, result: result.value } : { ok: false };
}

/** After a live game: a practice round of what the ticket's player missed. Never saved. */
export async function startLivePracticeAction(
  ticket: string,
  input: z.input<typeof roundInput>,
): Promise<SelfPacedRoundReply> {
  const parsed = roundInput.safeParse(input);
  const actor = parsed.success ? await actorOf(ticket) : null;
  if (!parsed.success || actor === null || parsed.data.practice === undefined) return { ok: false };
  const round = await getAppContainer().startLivePractice.execute({
    actor,
    practice: parsed.data.practice,
  });
  return round.ok ? { ok: true, round: round.value } : { ok: false };
}

export async function finishLivePracticeAction(
  ticket: string,
  input: z.input<typeof finishInput>,
): Promise<SelfPacedFinishReply> {
  const parsed = finishInput.safeParse(input);
  const actor = parsed.success ? await actorOf(ticket) : null;
  if (!parsed.success || actor === null || parsed.data.practice === undefined) return { ok: false };
  const result = await getAppContainer().finishLivePractice.execute({
    actor,
    ...withoutPractice(parsed.data),
    practice: parsed.data.practice,
  });
  return result.ok ? { ok: true, result: result.value } : { ok: false };
}
