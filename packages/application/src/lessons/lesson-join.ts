import {
  endLesson,
  isStaleLesson,
  joinLesson,
  ok,
  rosterNames,
  type LessonParticipant,
  type LessonParticipantId,
  type LessonSession,
  type LessonSessionId,
  type Result,
  type StudentId,
} from '@thp/domain';
import type {
  Clock,
  IdGenerator,
  LessonParticipantRepository,
  LessonSessionRepository,
  RandomTokenGenerator,
  StudentRepository,
  TicketSigner,
  TokenHasher,
} from '@thp/ports';
import { requireOpenSchool, type SchoolAccessDeps } from '../accounts/school-access.ts';
import { consentGate, type ConsentGateDeps } from '../consents/consent-rules.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { SeatProof } from '../live/live-join.ts';
import { lessonStudentTicket, readLessonTicket, type LessonActor } from './lesson-tickets.ts';

// Students join a lesson the way they join a game: the PIN on the board, then their own name.

interface PinDeps extends SchoolAccessDeps {
  readonly lessonSessions: LessonSessionRepository;
  readonly clock: Clock;
}

/** The open lesson behind a PIN; one left open too long is closed and not found. */
async function openByPin(deps: PinDeps, pin: string): Promise<Result<LessonSession, UseCaseError>> {
  const session = await deps.lessonSessions.findOpenByPin(pin.trim());
  if (session === null) return fail('not_found');
  const now = deps.clock.now();
  if (isStaleLesson(session, now)) {
    const ended = endLesson(session, now);
    if (ended.ok) await deps.lessonSessions.save(ended.value);
    return fail('not_found');
  }
  const open = await requireOpenSchool(deps, session.schoolId);
  return open.ok ? ok(session) : open;
}

interface RosterDeps extends PinDeps, ConsentGateDeps {
  readonly students: StudentRepository;
  readonly lessonParticipants: LessonParticipantRepository;
}

/** The class's students who may join: all, unless the school needs family consent first. */
async function rosterOf(deps: RosterDeps, session: LessonSession) {
  const gate = await consentGate(deps, session.schoolId);
  const students = (await deps.students.listByClass(session.schoolId, session.classId)).filter(
    (student) => gate.opensFor(student),
  );
  const joined = await deps.lessonParticipants.listBySession(session.schoolId, session.id);
  return { names: rosterNames(students), active: joined.filter((p) => p.removedAt === null) };
}

export interface LessonLobby {
  readonly sessionId: LessonSessionId;
  readonly title: string;
  readonly names: readonly {
    readonly studentId: StudentId;
    readonly name: string;
    readonly taken: boolean;
  }[];
}

export class FindLessonByPin {
  constructor(private readonly deps: RosterDeps) {}

  async execute(input: { readonly pin: string }): Promise<Result<LessonLobby, UseCaseError>> {
    const opened = await openByPin(this.deps, input.pin);
    if (!opened.ok) return opened;
    const session = opened.value;
    const { names, active } = await rosterOf(this.deps, session);
    const taken = new Set(active.map((p) => p.studentId));
    return ok({
      sessionId: session.id,
      title: session.title,
      names: names.map((n) => ({ ...n, taken: taken.has(n.studentId) })),
    });
  }
}

export interface LessonJoin {
  readonly sessionId: LessonSessionId;
  readonly participantId: LessonParticipantId;
  /** Lets this device connect to the realtime server. */
  readonly ticket: string;
  /** Kept by this device to rejoin after a disconnect; only its hash is stored. */
  readonly reconnectToken: string;
}

export interface LessonSeatDeps extends RosterDeps {
  readonly tokens: RandomTokenGenerator;
  readonly tokenHasher: TokenHasher;
  readonly ids: IdGenerator;
}

/** The student's place in a lesson: a new one, or their own again (see `takeSeat` for games). */
export async function takeLessonSeat(
  deps: LessonSeatDeps,
  session: LessonSession,
  studentId: string,
  proof: SeatProof,
): Promise<
  Result<{ readonly participant: LessonParticipant; readonly reconnectToken: string }, UseCaseError>
> {
  const { names, active } = await rosterOf(deps, session);
  const name = names.find((n) => n.studentId === studentId);
  if (name === undefined) return fail('not_found');
  const existing = active.find((p) => p.studentId === name.studentId);
  if (existing !== undefined) {
    if ('ownLink' in proof) return ok({ participant: existing, reconnectToken: '' });
    const token = proof.reconnectToken;
    const matches = token !== '' && (await deps.tokenHasher.hash(token)) === existing.tokenHash;
    return matches ? ok({ participant: existing, reconnectToken: token }) : fail('name_taken');
  }
  const reconnectToken = deps.tokens.generate();
  const participant = joinLesson({
    id: deps.ids.next() as LessonParticipantId,
    schoolId: session.schoolId,
    sessionId: session.id,
    studentId: name.studentId,
    firstName: name.name,
    tokenHash: await deps.tokenHasher.hash(reconnectToken),
    joinedAt: deps.clock.now(),
  });
  if (!participant.ok) return participant;
  try {
    await deps.lessonParticipants.save(participant.value);
  } catch {
    // Another device took the name between our check and this save.
    return fail('name_taken');
  }
  return ok({ participant: participant.value, reconnectToken });
}

/** Joins as the tapped student. A taken name opens only for the device holding its token. */
export class JoinLessonSession {
  constructor(private readonly deps: LessonSeatDeps & { readonly ticketSigner: TicketSigner }) {}

  async execute(input: {
    readonly pin: string;
    readonly studentId: string;
    readonly reconnectToken?: string;
  }): Promise<Result<LessonJoin, UseCaseError>> {
    const opened = await openByPin(this.deps, input.pin);
    if (!opened.ok) return opened;
    const seat = await takeLessonSeat(this.deps, opened.value, input.studentId, {
      reconnectToken: input.reconnectToken ?? '',
    });
    if (!seat.ok) return seat;
    const { participant, reconnectToken } = seat.value;
    return ok({
      sessionId: opened.value.id,
      participantId: participant.id,
      ticket: lessonStudentTicket(this.deps.ticketSigner, participant, this.deps.clock.now()),
      reconnectToken,
    });
  }
}

/** The actor behind a lesson ticket; a removed student is turned away. */
export class VerifyLessonTicket {
  constructor(
    private readonly deps: {
      readonly ticketSigner: TicketSigner;
      readonly lessonParticipants: LessonParticipantRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { readonly ticket: string }): Promise<Result<LessonActor, UseCaseError>> {
    const actor = readLessonTicket(this.deps.ticketSigner, input.ticket, this.deps.clock.now());
    if (actor === null) return fail('unauthenticated');
    if (actor.role === 'lesson_host') return ok(actor);
    const participant = await this.deps.lessonParticipants.findById(
      actor.schoolId,
      actor.participantId,
    );
    return participant?.sessionId === actor.sessionId && participant.removedAt === null
      ? ok(actor)
      : fail('unauthenticated');
  }
}
