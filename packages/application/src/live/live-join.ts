import {
  endSession,
  isStaleLiveSession,
  joinPlayer,
  ok,
  teamForNewPlayer,
  rosterNames,
  type LivePlayer,
  type LivePlayerId,
  type LiveSession,
  type LiveSessionId,
  type Result,
  type StudentId,
} from '@thp/domain';
import type {
  Clock,
  GameRepository,
  IdGenerator,
  LivePlayerRepository,
  LiveSessionRepository,
  RandomTokenGenerator,
  StudentRepository,
  TicketSigner,
  TokenHasher,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { playerTicket, readTicket, type LiveActor } from './live-tickets.ts';
import { requireOpenSchool, type SchoolAccessDeps } from '../accounts/school-access.ts';
import { consentGate, type ConsentGateDeps } from '../consents/consent-rules.ts';

// What a student does without an account: enter the session's PIN, then tap their own name.

interface PinDeps extends SchoolAccessDeps {
  readonly liveSessions: LiveSessionRepository;
  readonly clock: Clock;
}

/**
 * The open session behind a PIN; one left open too long is closed and not found, and one of a
 * school whose trial or plan has ended is closed to players.
 */
async function openByPin(deps: PinDeps, pin: string): Promise<Result<LiveSession, UseCaseError>> {
  const session = await deps.liveSessions.findOpenByPin(pin.trim());
  if (session === null) return fail('not_found');
  if (isStaleLiveSession(session, deps.clock.now())) {
    const ended = endSession(session, deps.clock.now());
    if (ended.ok) await deps.liveSessions.save(ended.value);
    return fail('not_found');
  }
  const open = await requireOpenSchool(deps, session.schoolId);
  return open.ok ? ok(session) : open;
}

export interface LiveLobby {
  readonly sessionId: LiveSessionId;
  readonly title: string;
  /** The class's first names (a last initial where two match), and which are taken. */
  readonly names: readonly {
    readonly studentId: StudentId;
    readonly name: string;
    readonly taken: boolean;
  }[];
}

interface RosterDeps extends PinDeps, ConsentGateDeps {
  readonly students: StudentRepository;
  readonly livePlayers: LivePlayerRepository;
}

/** The class's students who may play: all, unless the school needs family consent first. */
async function rosterOf(deps: RosterDeps, session: LiveSession) {
  const gate = await consentGate(deps, session.schoolId);
  const students = (await deps.students.listByClass(session.schoolId, session.classId)).filter(
    (student) => gate.opensFor(student),
  );
  const players = await deps.livePlayers.listBySessions(session.schoolId, [session.id]);
  const active = players.filter((p) => p.removedAt === null);
  return { names: rosterNames(students), active };
}

export class FindLiveSessionByPin {
  constructor(private readonly deps: RosterDeps & { readonly games: GameRepository }) {}

  async execute(input: { readonly pin: string }): Promise<Result<LiveLobby, UseCaseError>> {
    const opened = await openByPin(this.deps, input.pin);
    if (!opened.ok) return opened;
    const session = opened.value;
    const game = await this.deps.games.findById(session.schoolId, session.gameId);
    const { names, active } = await rosterOf(this.deps, session);
    const taken = new Set(active.map((p) => p.studentId));
    return ok({
      sessionId: session.id,
      title: game?.title ?? '',
      names: names.map((n) => ({ ...n, taken: taken.has(n.studentId) })),
    });
  }
}

export interface LiveJoin {
  readonly sessionId: LiveSessionId;
  readonly playerId: LivePlayerId;
  /** Lets this device connect to the realtime server. */
  readonly ticket: string;
  /** Kept by this device to rejoin after a disconnect; only its hash is stored. */
  readonly reconnectToken: string;
}

/** How a device shows a name is theirs: the student's own link, or the token it was given. */
export type SeatProof = { readonly ownLink: true } | { readonly reconnectToken: string };

export interface SeatDeps extends RosterDeps {
  readonly tokens: RandomTokenGenerator;
  readonly tokenHasher: TokenHasher;
  readonly ids: IdGenerator;
}

/**
 * The student's seat in a session: a new one, or their own again. A taken name opens only for the
 * device holding its token, or from the student's own link.
 */
export async function takeSeat(
  deps: SeatDeps,
  session: LiveSession,
  studentId: string,
  proof: SeatProof,
): Promise<Result<{ readonly player: LivePlayer; readonly reconnectToken: string }, UseCaseError>> {
  const { names, active } = await rosterOf(deps, session);
  const name = names.find((n) => n.studentId === studentId);
  if (name === undefined) return fail('not_found');
  const existing = active.find((p) => p.studentId === name.studentId);
  if (existing !== undefined) {
    if ('ownLink' in proof) return ok({ player: existing, reconnectToken: '' });
    const token = proof.reconnectToken;
    const matches = token !== '' && (await deps.tokenHasher.hash(token)) === existing.tokenHash;
    return matches ? ok({ player: existing, reconnectToken: token }) : fail('name_taken');
  }
  const reconnectToken = deps.tokens.generate();
  const player = joinPlayer({
    id: deps.ids.next() as LivePlayerId,
    schoolId: session.schoolId,
    sessionId: session.id,
    studentId: name.studentId,
    firstName: name.name,
    tokenHash: await deps.tokenHasher.hash(reconnectToken),
    joinedAt: deps.clock.now(),
    team: teamForNewPlayer(session.teamCount, active),
  });
  if (!player.ok) return player;
  try {
    await deps.livePlayers.save(player.value);
  } catch {
    // Another device took the name between our check and this save.
    return fail('name_taken');
  }
  return ok({ player: player.value, reconnectToken });
}

/** Joins as the tapped student. A taken name opens only for the device holding its token. */
export class JoinLiveSession {
  constructor(private readonly deps: SeatDeps & { readonly ticketSigner: TicketSigner }) {}

  async execute(input: {
    readonly pin: string;
    readonly studentId: string;
    readonly reconnectToken?: string;
  }): Promise<Result<LiveJoin, UseCaseError>> {
    const opened = await openByPin(this.deps, input.pin);
    if (!opened.ok) return opened;
    const seat = await takeSeat(this.deps, opened.value, input.studentId, {
      reconnectToken: input.reconnectToken ?? '',
    });
    if (!seat.ok) return seat;
    const { player, reconnectToken } = seat.value;
    return ok({
      sessionId: opened.value.id,
      playerId: player.id,
      ticket: playerTicket(this.deps.ticketSigner, player, this.deps.clock.now()),
      reconnectToken,
    });
  }
}

/** The actor behind a ticket presented to the realtime server; a removed player is turned away. */
export class VerifyLiveTicket {
  constructor(
    private readonly deps: {
      readonly ticketSigner: TicketSigner;
      readonly livePlayers: LivePlayerRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { readonly ticket: string }): Promise<Result<LiveActor, UseCaseError>> {
    const actor = readTicket(this.deps.ticketSigner, input.ticket, this.deps.clock.now());
    if (actor === null) return fail('unauthenticated');
    if (actor.role !== 'player') return ok(actor);
    const player = await this.deps.livePlayers.findById(actor.schoolId, actor.playerId);
    return player?.sessionId === actor.sessionId && player.removedAt === null
      ? ok(actor)
      : fail('unauthenticated');
  }
}
