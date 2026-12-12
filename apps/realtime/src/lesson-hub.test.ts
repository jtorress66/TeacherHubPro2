import { describe, expect, it } from 'vitest';
import {
  hostTicket,
  lessonHostTicket,
  lessonStudentTicket,
  type LessonView,
} from '@thp/application';
import { blankSlide, type LessonParticipantId, type StudentId, type UserId } from '@thp/domain';
import {
  aLessonParticipant,
  aLessonSession,
  aLiveSession,
  FakeTicketSigner,
  FixedClock,
  InMemoryLessonParticipantRepository,
  InMemoryLessonResponseRepository,
  InMemoryLessonSessionRepository,
} from '@thp/testing';
import { createLessonCommands } from './lesson-commands.ts';
import { LessonHub } from './lesson-hub.ts';
import type { Connection } from './session-rooms.ts';

interface Sent {
  readonly type: string;
  readonly view?: LessonView;
  readonly code?: string;
}

class FakeConnection implements Connection {
  readonly sent: Sent[] = [];
  closed = false;

  send(message: object): void {
    this.sent.push(message as Sent);
  }

  close(): void {
    this.closed = true;
  }

  lastView(): LessonView | undefined {
    return this.sent.flatMap((m) => (m.view === undefined ? [] : [m.view])).at(-1);
  }

  lastError(): string | undefined {
    return this.sent.flatMap((m) => (m.type === 'error' ? [m.code] : [])).at(-1);
  }
}

async function setUp() {
  const clock = new FixedClock(new Date('2026-12-11T14:00:00Z'));
  const deps = {
    clock,
    lessonSessions: new InMemoryLessonSessionRepository(),
    lessonParticipants: new InMemoryLessonParticipantRepository(),
    lessonResponses: new InMemoryLessonResponseRepository(),
    ticketSigner: new FakeTicketSigner(),
  };
  const session = aLessonSession();
  await deps.lessonSessions.save(session);
  const ana = aLessonParticipant();
  const ben = aLessonParticipant({
    id: 'participant-2' as LessonParticipantId,
    studentId: 'student-2' as StudentId,
    firstName: 'Ben',
  });
  await deps.lessonParticipants.save(ana);
  await deps.lessonParticipants.save(ben);
  const hub = new LessonHub(createLessonCommands(deps));
  const connect = async (ticket: string) => {
    const connection = new FakeConnection();
    await hub.receive(connection, JSON.stringify({ type: 'hello', ticket }));
    return connection;
  };
  const host = await connect(
    lessonHostTicket(deps.ticketSigner, session, 'teacher-1' as UserId, clock.now()),
  );
  const anaScreen = await connect(lessonStudentTicket(deps.ticketSigner, ana, clock.now()));
  const benScreen = await connect(lessonStudentTicket(deps.ticketSigner, ben, clock.now()));
  const send = (connection: Connection, message: object) =>
    hub.receive(connection, JSON.stringify(message));
  return { deps, hub, session, host, anaScreen, benScreen, send, connect };
}

describe('the live lesson hub', () => {
  it('sends the teacher the PIN and the students their view without it', async () => {
    const { host, anaScreen, session } = await setUp();
    expect(host.lastView()).toMatchObject({ role: 'host', pin: session.pin, joined: 2 });
    expect(anaScreen.lastView()).toMatchObject({ role: 'student', pin: null, status: 'lobby' });
  });

  it('turns away a live game ticket', async () => {
    const { deps, connect } = await setUp();
    const game = hostTicket(
      deps.ticketSigner,
      aLiveSession(),
      'teacher-1' as UserId,
      deps.clock.now(),
    );
    const screen = await connect(game);
    expect(screen.lastError()).toBe('unauthenticated');
    expect(screen.closed).toBe(true);
  });

  it('moves every screen to the slide the teacher goes to', async () => {
    const { host, anaScreen, benScreen, send } = await setUp();
    await send(host, { type: 'start' });
    await send(host, { type: 'go', slide: 1 });
    for (const screen of [host, anaScreen, benScreen]) {
      expect(screen.lastView()).toMatchObject({ status: 'live', current: 1 });
    }
  });

  it('counts a student’s answer on the teacher’s screen and keeps it on theirs', async () => {
    const { host, anaScreen, send } = await setUp();
    await send(host, { type: 'start' });
    await send(host, { type: 'go', slide: 1 });
    await send(anaScreen, { type: 'answer', slide: 1, choice: 0 });
    expect(host.lastView()).toMatchObject({ answered: 1 });
    expect(anaScreen.lastView()?.yourAnswer).toEqual({ kind: 'choice', choice: 0 });
  });

  it('does not let a student run the lesson', async () => {
    const { host, anaScreen, send } = await setUp();
    await send(anaScreen, { type: 'start' });
    expect(anaScreen.lastError()).toBe('forbidden');
    expect(host.lastView()?.status).toBe('lobby');
  });

  it('refuses an answer once the teacher locks the slide', async () => {
    const { host, anaScreen, send } = await setUp();
    await send(host, { type: 'start' });
    await send(host, { type: 'go', slide: 1 });
    await send(host, { type: 'lock', locked: true });
    await send(anaScreen, { type: 'answer', slide: 1, choice: 0 });
    expect(anaScreen.lastError()).toBe('not_allowed');
    expect(host.lastView()).toMatchObject({ answered: 0, locked: true });
  });

  it('keeps a quick check’s answer and the results off students’ devices until shown', async () => {
    const { host, anaScreen, send } = await setUp();
    await send(host, { type: 'start' });
    await send(host, { type: 'go', slide: 2 });
    expect(anaScreen.lastView()?.slide.activity?.kind).toBe('poll');
    expect(anaScreen.lastView()?.results).toBeNull();
    await send(host, { type: 'results', shown: true });
    expect(anaScreen.lastView()?.slide.activity).toMatchObject({ answer: 1 });
    expect(anaScreen.lastView()?.results).toMatchObject({ kind: 'choices', answer: 1 });
  });

  it('shows names on the teacher’s screen only when turned on', async () => {
    const { host, send } = await setUp();
    expect(host.lastView()?.people).toBeNull();
    await send(host, { type: 'names', shown: true });
    expect(host.lastView()?.people?.map((p) => p.name)).toEqual(['Ana', 'Ben']);
  });

  it('hides one answer from the screens', async () => {
    const { host, anaScreen, send, deps } = await setUp();
    await deps.lessonSessions.save(
      aLessonSession({
        slides: [
          blankSlide('title', 'Volcanoes'),
          {
            ...blankSlide('content', 'Think'),
            activity: { kind: 'open_answer', prompt: 'Why do volcanoes erupt?' },
          },
        ],
      }),
    );
    await send(host, { type: 'start' });
    await send(host, { type: 'go', slide: 1 });
    await send(anaScreen, { type: 'answer', slide: 1, text: 'Something rude' });
    await send(host, { type: 'hide', participantId: 'participant-1', slide: 1, hidden: true });
    const results = host.lastView()?.results;
    expect(results).toMatchObject({ kind: 'texts', total: 1, answers: [] });
  });

  it('closes a removed student’s screen and stops counting them', async () => {
    const { host, anaScreen, benScreen, send } = await setUp();
    await send(host, { type: 'remove', participantId: 'participant-1' });
    expect(anaScreen.lastError()).toBe('removed');
    expect(anaScreen.closed).toBe(true);
    expect(benScreen.closed).toBe(false);
    expect(host.lastView()?.joined).toBe(1);
  });

  it('ends the lesson on every screen', async () => {
    const { host, anaScreen, send } = await setUp();
    await send(host, { type: 'start' });
    await send(host, { type: 'end' });
    expect(anaScreen.lastView()?.status).toBe('ended');
  });

  it('answers a malformed message with an error', async () => {
    const { host, send } = await setUp();
    await send(host, { type: 'go', slide: 'two' });
    expect(host.lastError()).toBe('invalid_message');
  });

  it('stops sending to a screen that disconnected', async () => {
    const { hub, host, anaScreen, send } = await setUp();
    hub.disconnect(anaScreen);
    const before = anaScreen.sent.length;
    await send(host, { type: 'start' });
    expect(anaScreen.sent.length).toBe(before);
  });
});
