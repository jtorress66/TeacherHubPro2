import { describe, expect, it } from 'vitest';
import type { GameId, GamePlayId, LivePlayerId, LiveSessionId, QuestionId } from '@thp/domain';
import {
  aGame,
  aGamePlay,
  aLiveAnswer,
  aLivePlayer,
  aLiveSession,
  aSubmission,
  sampleGameContent,
} from '@thp/testing';
import {
  GetClassroomIntelligence,
  GetClassSkills,
  GetStudentSkills,
  SaveQuestions,
  SetAssignmentStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const nf = 'CCSS.Math.Content.4.NF.A.1';
const cmp = 'CCSS.Math.Content.4.NF.A.2';

/** A three-question fractions quiz: two questions on nf, one on cmp. Ana scored 20 of 30. */
async function quizClass(world: World, email?: string) {
  const s = await gradedClass(world, email);
  const quiz = await s.assign('Fractions quiz', 'Pruebas cortas', 30, '2026-12-01');
  const base = { actor: s.actor, classId: s.cls.id, assignmentId: quiz.id };
  valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [nf, cmp] }));
  const q = (id: string, codes: string[]) => ({
    id: id as QuestionId,
    type: 'short_answer' as const,
    prompt: `Question ${id}`,
    modelAnswer: '1/2',
    points: 10,
    standards: codes,
  });
  valueOf(
    await new SaveQuestions(world).execute({
      ...base,
      questions: [q('q1', [nf]), q('q2', [nf]), q('q3', [cmp])],
    }),
  );
  await world.submissions.save({
    ...aSubmission({
      schoolId: s.actor.schoolId,
      assignmentId: quiz.id,
      studentId: s.ana.id,
      maxPoints: 30,
      questionScores: {
        ['q1' as QuestionId]: { score: 10, feedback: null, source: 'auto' },
        ['q2' as QuestionId]: { score: 10, feedback: null, source: 'auto' },
        ['q3' as QuestionId]: { score: 0, feedback: null, source: 'auto' },
      },
    }),
    status: 'confirmed',
    finalScore: 20,
    confirmedBy: s.actor.id,
  });
  await s.grade(quiz.id, [{ studentId: s.ana.id, status: 'graded', score: 20 }]);
  return { ...s, quiz };
}

const skillsOf = (world: World, s: Awaited<ReturnType<typeof quizClass>>) =>
  new GetStudentSkills(world).execute({ actor: s.actor, classId: s.cls.id, studentId: s.ana.id });

describe('Student skill levels on the student page', () => {
  it('reads the student’s confirmed per-question scores into a level per standard', async () => {
    const world = makeWorld();
    const s = await quizClass(world);

    const skills = valueOf(await skillsOf(world, s));

    expect(skills.find((k) => k.standard.code === nf)).toMatchObject({
      level: 'not_enough',
      questions: 2,
      assignments: [{ id: s.quiz.id, title: 'Fractions quiz' }],
    });
    // Ben has no grade: nothing about him reaches Ana's levels.
    const ben = valueOf(
      await new GetStudentSkills(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ben.id,
      }),
    );
    expect(ben.every((k) => k.questions === 0)).toBe(true);
  });

  it('adds the student’s game plays and live-game answers as practice', async () => {
    const world = makeWorld();
    const s = await quizClass(world);
    const items = sampleGameContent.questions.items.map((item) => ({ ...item, standards: [nf] }));
    const game = aGame({
      id: 'fractions-game' as GameId,
      schoolId: s.actor.schoolId,
      teacherId: s.actor.id,
      classId: s.cls.id,
      content: { kind: 'questions', items },
    });
    await world.games.save(game);
    const play = (id: string, studentId: typeof s.ana.id, score: number) =>
      world.gamePlays.save(
        aGamePlay({
          id: id as GamePlayId,
          schoolId: s.actor.schoolId,
          gameId: game.id,
          classId: s.cls.id,
          studentId,
          score,
          total: 4,
        }),
      );
    await play('p1', s.ana.id, 4);
    await play('p2', s.ana.id, 2);
    await play('p3', s.ben.id, 0);
    const session = aLiveSession({
      id: 'live-f' as LiveSessionId,
      schoolId: s.actor.schoolId,
      teacherId: s.actor.id,
      gameId: game.id,
      classId: s.cls.id,
    });
    await world.liveSessions.save(session);
    const player = (id: string, studentId: typeof s.ana.id) =>
      world.livePlayers.save(
        aLivePlayer({
          id: id as LivePlayerId,
          schoolId: s.actor.schoolId,
          sessionId: session.id,
          studentId,
          tokenHash: `hash-${id}`,
        }),
      );
    await player('pa', s.ana.id);
    await player('pb', s.ben.id);
    const answer = (playerId: string, question: number, correct: boolean, scored = true) =>
      world.liveAnswers.save(
        aLiveAnswer({
          schoolId: s.actor.schoolId,
          sessionId: session.id,
          playerId: playerId as LivePlayerId,
          question,
          correct,
          scored,
        }),
      );
    await answer('pa', 0, true);
    await answer('pa', 1, false);
    await answer('pa', 2, true, false); // a poll vote never counts
    await answer('pb', 0, false);

    const skills = valueOf(await skillsOf(world, s));

    // Plays 6 of 8, live 1 of 2: 7 of 10. The level still comes from graded work only.
    expect(skills.find((k) => k.standard.code === nf)).toMatchObject({
      level: 'not_enough',
      practice: { games: 1, answered: 10, percent: 70 },
    });
  });

  it('is for the class’s teacher or an admin; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await quizClass(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const asActor = (actor: typeof s.actor) =>
      new GetStudentSkills(world).execute({ actor, classId: s.cls.id, studentId: s.ana.id });

    expect(await asActor(colleagueOf(s.actor))).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect((await asActor(colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
    expect(await asActor(outsider)).toEqual({ ok: false, error: { code: 'not_found' } });
    // A student of another class, asked for through this class, is not found.
    const other = await gradedClass(world, 'other@school.edu');
    expect(
      await new GetStudentSkills(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: other.ana.id,
      }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });
});

describe('Classroom Intelligence: a class’s skills in groups', () => {
  /** A second graded quiz on nf: Ana 10/10, Ben 5/10, Cara missing. */
  async function twoQuizzes(world: World, email?: string) {
    const s = await quizClass(world, email);
    const second = await s.assign('Fractions 2', 'Pruebas cortas', 10, '2026-12-08');
    valueOf(
      await new SetAssignmentStandards(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        assignmentId: second.id,
        standards: [nf],
      }),
    );
    await s.grade(second.id, [
      { studentId: s.ana.id, status: 'graded', score: 10 },
      { studentId: s.ben.id, status: 'graded', score: 5 },
      { studentId: s.cara.id, status: 'missing' },
    ]);
    return s;
  }

  it('groups the roster on each standard, with the evidence behind each group', async () => {
    const world = makeWorld();
    const s = await twoQuizzes(world);

    const { skills } = valueOf(
      await new GetClassSkills(world).execute({ actor: s.actor, classId: s.cls.id }),
    );

    const fractions = skills.find((k) => k.standard.code === nf);
    // Ana: 20 of 20 on two quizzes. Ben: one 10-point quiz only. Cara: nothing confirmed.
    expect(fractions?.groups.demonstrated).toEqual([
      { studentId: s.ana.id, name: 'Ana Zayas', percent: 100, questions: 3 },
    ]);
    expect(fractions?.groups.not_enough.map((m) => m.name)).toEqual(['Ben Acosta', 'Cara Morales']);
    expect(fractions).toMatchObject({ questions: 4, assignments: 2 });
  });

  it('shows each of the teacher’s classes with the standards needing attention', async () => {
    const world = makeWorld();
    const s = await twoQuizzes(world);

    const classes = await new GetClassroomIntelligence(world).execute({ actor: s.actor });

    expect(classes.map((c) => c.cls.id)).toEqual([s.cls.id]);
    // cmp has one question on one quiz for everyone: nobody is levelled yet, so it waits.
    expect(classes[0]?.skills.map((k) => k.standard.code)).toEqual([nf]);
    expect(
      await new GetClassroomIntelligence(world).execute({ actor: colleagueOf(s.actor) }),
    ).toEqual([]);
  });

  it('is for the class’s teacher or an admin; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await twoQuizzes(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const asActor = (actor: typeof s.actor) =>
      new GetClassSkills(world).execute({ actor, classId: s.cls.id });

    expect(await asActor(colleagueOf(s.actor))).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect((await asActor(colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
    expect(await asActor(outsider)).toEqual({ ok: false, error: { code: 'not_found' } });
  });
});
