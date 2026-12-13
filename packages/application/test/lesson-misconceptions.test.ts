import { describe, expect, it } from 'vitest';
import type { JobId, PresentationId } from '@thp/domain';
import { aPresentation, FakeMisconceptionWriter, lessonSlides } from '@thp/testing';
import {
  DeleteLessonSession,
  EndLesson,
  GetLessonMisconceptions,
  GoToLessonSlide,
  HideLessonResponse,
  JoinLessonSession,
  LessonMisconceptionsHandler,
  OpenLessonHost,
  RequestLessonMisconceptions,
  StartLesson,
  StartLessonSession,
  SubmitLessonResponse,
  VerifyLessonTicket,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

/** A lesson on the teacher's Volcanoes slides (a poll on slide 2, a quick check on slide 3). */
async function setUp(world: World, email?: string) {
  const setup = await gradedClass(world, email);
  const presentation = aPresentation({
    id: `deck-${email ?? 'a'}` as PresentationId,
    schoolId: setup.actor.schoolId,
    teacherId: setup.actor.id,
    name: 'Volcanoes',
    slides: lessonSlides,
  });
  await world.presentations.save(presentation);
  const session = valueOf(
    await new StartLessonSession(world).execute({
      actor: setup.actor,
      presentationId: presentation.id,
      classId: setup.cls.id,
    }),
  );
  const hostTicket = valueOf(
    await new OpenLessonHost(world).execute({ actor: setup.actor, sessionId: session.id }),
  ).ticket;
  const host = valueOf(await new VerifyLessonTicket(world).execute({ ticket: hostTicket }));
  const join = async (studentId: string) => {
    const joined = valueOf(
      await new JoinLessonSession(world).execute({ pin: session.pin, studentId }),
    );
    return {
      participantId: joined.participantId,
      actor: valueOf(await new VerifyLessonTicket(world).execute({ ticket: joined.ticket })),
    };
  };
  valueOf(await new StartLesson(world).execute({ actor: host }));
  return { ...setup, session, host, join };
}

/** Ben then Ana join; on the quick check Ben picks the right answer and Ana the wrong one. */
async function answeredLesson(world: World) {
  const s = await setUp(world);
  const ben = await s.join(s.ben.id);
  const ana = await s.join(s.ana.id);
  valueOf(await new GoToLessonSlide(world).execute({ actor: s.host, slide: 2 }));
  const answer = (student: typeof ben, choice: number) =>
    new SubmitLessonResponse(world).execute({ actor: student.actor, slide: 2, answer: { choice } });
  valueOf(await answer(ben, 1));
  valueOf(await answer(ana, 0));
  valueOf(await new EndLesson(world).execute({ actor: s.host }));
  return s;
}

const request = (world: World, s: Awaited<ReturnType<typeof answeredLesson>>) =>
  new RequestLessonMisconceptions(world).execute({ actor: s.actor, sessionId: s.session.id });

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext(['lesson.misconceptions']);
  if (claimed === null) throw new Error('no job');
  const result = await new LessonMisconceptionsHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  return result;
}

describe('Live lessons: the AI summary of what the class misunderstood', () => {
  it('sends numbered answers, never names, and shows the teacher who each number is', async () => {
    const world = makeWorld();
    const s = await answeredLesson(world);
    const job = valueOf(await request(world, s));
    expect(job.kind).toBe('lesson.misconceptions');
    valueOf(await runJob(world));

    const [sent] = world.misconceptionWriter.requests;
    expect(sent).toEqual({
      language: s.actor.language,
      title: 'Volcanoes',
      studentCount: 2,
      slides: [
        {
          slide: 3,
          title: 'Check',
          kind: 'quick_check',
          prompt: 'Lava is…',
          options: ['A. Cold rock', 'B. Melted rock'],
          rightAnswer: 'B. Melted rock',
          answers: [
            { student: 1, answer: 'B. Melted rock' },
            { student: 2, answer: 'A. Cold rock' },
          ],
        },
      ],
    });
    for (const name of ['Ana', 'Ben', 'Zayas', 'Acosta', 'Ciencias']) {
      expect(JSON.stringify(sent)).not.toContain(name);
    }

    const draft = valueOf(
      await new GetLessonMisconceptions(world).execute({ actor: s.actor, jobId: job.id }),
    );
    expect(draft.session.id).toBe(s.session.id);
    expect(draft.summary.misunderstandings[0]).toMatchObject({ slide: 3, students: [1, 2] });
    expect(draft.students).toEqual([
      { number: 1, name: 'Ben' },
      { number: 2, name: 'Ana' },
    ]);
  });

  it('writes in the language the slides were made in, when that differs from the teacher’s', async () => {
    const world = makeWorld();
    const s = await answeredLesson(world);
    const session = await world.lessonSessions.findById(s.actor.schoolId, s.session.id);
    if (session === null) throw new Error('no lesson');
    await world.lessonSessions.save({ ...session, language: 'fr' });
    valueOf(await request(world, s));
    valueOf(await runJob(world));
    expect(world.misconceptionWriter.requests[0]?.language).toBe('fr');
  });

  it('waits until the lesson has ended', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(
      await new RequestLessonMisconceptions(world).execute({
        actor: s.actor,
        sessionId: s.session.id,
      }),
    ).toEqual({ ok: false, error: { code: 'lesson_not_ended' } });
  });

  it('needs at least one answer the teacher kept', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    valueOf(await new GoToLessonSlide(world).execute({ actor: s.host, slide: 1 }));
    valueOf(
      await new SubmitLessonResponse(world).execute({
        actor: ana.actor,
        slide: 1,
        answer: { choice: 0 },
      }),
    );
    valueOf(
      await new HideLessonResponse(world).execute({
        actor: s.host,
        participantId: ana.participantId,
        slide: 1,
        hidden: true,
      }),
    );
    valueOf(await new EndLesson(world).execute({ actor: s.host }));
    expect(
      await new RequestLessonMisconceptions(world).execute({
        actor: s.actor,
        sessionId: s.session.id,
      }),
    ).toEqual({ ok: false, error: { code: 'no_answers' } });
  });

  it('only the lesson’s teacher may ask, or open the draft; another school’s teacher finds nothing', async () => {
    const world = makeWorld();
    const s = await answeredLesson(world);
    const colleague = colleagueOf(s.actor);
    const outsider = (await setUp(world, 'outsider@other.edu')).actor;
    expect(outsider.schoolId).not.toBe(s.actor.schoolId);
    expect(
      await new RequestLessonMisconceptions(world).execute({
        actor: colleague,
        sessionId: s.session.id,
      }),
    ).toEqual(forbidden);
    expect(
      await new RequestLessonMisconceptions(world).execute({
        actor: outsider,
        sessionId: s.session.id,
      }),
    ).toEqual(notFound);

    const job = valueOf(await request(world, s));
    valueOf(await runJob(world));
    for (const actor of [colleague, outsider]) {
      expect(await new GetLessonMisconceptions(world).execute({ actor, jobId: job.id })).toEqual(
        notFound,
      );
    }
    expect(
      await new GetLessonMisconceptions(world).execute({
        actor: s.actor,
        jobId: 'job-x' as JobId,
      }),
    ).toEqual(notFound);
  });

  it('a deleted lesson takes its draft with it', async () => {
    const world = makeWorld();
    const s = await answeredLesson(world);
    const job = valueOf(await request(world, s));
    valueOf(await runJob(world));
    valueOf(
      await new DeleteLessonSession(world).execute({ actor: s.actor, sessionId: s.session.id }),
    );
    expect(
      await new GetLessonMisconceptions(world).execute({ actor: s.actor, jobId: job.id }),
    ).toEqual(notFound);
  });

  it('needs AI access', async () => {
    const world = makeWorld();
    const s = await answeredLesson(world);
    advanceDays(world, 8);
    expect(await request(world, s)).toEqual({
      ok: false,
      error: { code: 'subscription_required' },
    });
  });

  it('a failed draft fails the job', async () => {
    const world = {
      ...makeWorld(),
      misconceptionWriter: new FakeMisconceptionWriter('ai_unavailable'),
    };
    const s = await answeredLesson(world);
    valueOf(await request(world, s));
    expect(await runJob(world)).toEqual({ ok: false, error: { code: 'ai_unavailable' } });
  });
});
