import { describe, expect, it } from 'vitest';
import type { QuestionId, SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import { IssueLinks, ListAssignmentSummaries, SaveQuestions, SubmitAnswers } from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const outsider = aUser({ id: 'u-9' as UserId, schoolId: 'school-9' as SchoolId, email: 'o@x.edu' });

const question = {
  id: 'q1' as QuestionId,
  type: 'short_answer' as const,
  prompt: 'Why day and night?',
};

describe('ListAssignmentSummaries', () => {
  it('lists the class’s assignments by due date, each with where it stands', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    const undated = await setup.assign('Reading log', 'Pruebas cortas', 10);
    const later = await setup.assign('Space essay', 'Pruebas cortas', 100, '2026-10-20');
    const sooner = await setup.assign('Planets quiz', 'Pruebas cortas', 20, '2026-10-01');
    const base = { actor: setup.actor, classId: setup.cls.id };
    valueOf(
      await new SaveQuestions(world).execute({
        ...base,
        assignmentId: sooner.id,
        questions: [question],
      }),
    );
    const [link] = valueOf(await new IssueLinks(world).execute(base));
    if (link === undefined) throw new Error('no link');
    valueOf(
      await new SubmitAnswers(world).execute({
        token: link.token,
        assignmentId: sooner.id,
        answers: { q1: 'The Earth turns.' },
      }),
    );

    const listed = valueOf(await new ListAssignmentSummaries(world).execute(base));

    expect(listed.studentCount).toBe(3);
    expect(listed.assignments.map((row) => row.assignment.id)).toEqual([
      sooner.id,
      later.id,
      undated.id,
    ]);
    expect(listed.assignments[0]).toMatchObject({
      ready: true,
      questionCount: 1,
      handedIn: 1,
      toReview: 1,
    });
    expect(listed.assignments[1]).toMatchObject({
      ready: false,
      questionCount: 0,
      handedIn: 0,
      toReview: 0,
    });
  });

  it('shows a school admin the list, and keeps it from another teacher and another school', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    await setup.assign('Space essay', 'Pruebas cortas', 100);
    const list = new ListAssignmentSummaries(world);

    expect(
      (
        await list.execute({
          actor: colleagueOf(setup.actor, 'school_admin'),
          classId: setup.cls.id,
        })
      ).ok,
    ).toBe(true);
    expect(
      await list.execute({ actor: colleagueOf(setup.actor), classId: setup.cls.id }),
    ).toMatchObject({ ok: false });
    expect(await list.execute({ actor: outsider, classId: setup.cls.id })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });
});
