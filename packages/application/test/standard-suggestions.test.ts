import { describe, expect, it } from 'vitest';
import type { QuestionId } from '@thp/domain';
import { FakeStandardsSuggester } from '@thp/testing';
import {
  ApproveStandardSuggestions,
  GetStandardSuggestions,
  ListApprovals,
  RequestStandardSuggestions,
  SaveQuestions,
  SetAssignmentStandards,
  StandardSuggestionsHandler,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const compare = 'CCSS.Math.Content.4.NF.A.2';
const q1 = 'q1' as QuestionId;
const q2 = 'q2' as QuestionId;

/** A fractions quiz testing two standards, with a multiple-choice and a short-answer question. */
async function quiz(world: World, email?: string) {
  const setup = await gradedClass(world, email);
  const assignment = await setup.assign('Fractions quiz', 'Pruebas cortas', 20);
  const base = { actor: setup.actor, classId: setup.cls.id, assignmentId: assignment.id };
  valueOf(
    await new SetAssignmentStandards(world).execute({ ...base, standards: [fractions, compare] }),
  );
  valueOf(
    await new SaveQuestions(world).execute({
      ...base,
      questions: [
        {
          id: q1,
          type: 'multiple_choice',
          prompt: 'Which equals 1/2?',
          options: ['2/4', '1/3'],
          correctOption: 0,
        },
        { id: q2, type: 'short_answer', prompt: 'Which is greater?', modelAnswer: '3/5' },
      ],
    }),
  );
  return { ...setup, assignment, base };
}

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext(['assignment.standards']);
  if (claimed === null) throw new Error('no job');
  const result = await new StandardSuggestionsHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  return result;
}

describe('Suggest standards with AI', () => {
  it('sends only the questions and the assignment’s standards, then shows the draft', async () => {
    const world = makeWorld();
    const s = await quiz(world);

    const job = valueOf(await new RequestStandardSuggestions(world).execute(s.base));
    expect(job.kind).toBe('assignment.standards');
    valueOf(await runJob(world));

    const [sent] = world.standardsSuggester.requests;
    expect(sent?.title).toBe('Fractions quiz');
    expect(sent?.standards.map((standard) => standard.code)).toEqual([fractions, compare]);
    expect(sent?.standards[0]?.description).toMatch(/equivalent/u);
    expect(sent?.questions).toEqual([
      { id: q1, type: 'multiple_choice', prompt: 'Which equals 1/2?', options: ['2/4', '1/3'] },
      { id: q2, type: 'short_answer', prompt: 'Which is greater?', options: [] },
    ]);
    // No answers, model answers, students or class.
    for (const hidden of ['3/5', 'Ana', 'Ciencias', '"correctOption"']) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }

    const draft = valueOf(
      await new GetStandardSuggestions(world).execute({ actor: s.actor, jobId: job.id }),
    );
    expect(draft.assignment.id).toBe(s.assignment.id);
    expect(draft.classId).toBe(s.cls.id);
    expect(draft.suggestions).toEqual([
      { questionId: q1, codes: [fractions] },
      { questionId: q2, codes: [fractions] },
    ]);
  });

  it('saves only what the teacher approves, and logs the approval', async () => {
    const world = makeWorld();
    const s = await quiz(world);

    const saved = valueOf(
      await new ApproveStandardSuggestions(world).execute({
        ...s.base,
        tags: { q1: [fractions], q2: [compare] },
      }),
    );

    expect(saved.questions.map((q) => q.standards)).toEqual([[fractions], [compare]]);
    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]?.event).toMatchObject({
      action: 'ai_standards_approved',
      actorId: s.actor.id,
      targetId: s.assignment.id,
      classId: s.cls.id,
      count: 2,
    });
    expect(approvals.rows[0]?.item).toEqual({ kind: 'title', text: 'Fractions quiz' });
  });

  it('needs standards on the assignment and questions to tag', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    const assignment = await setup.assign('Empty quiz', 'Pruebas cortas', 20);
    const base = { actor: setup.actor, classId: setup.cls.id, assignmentId: assignment.id };

    expect(await new RequestStandardSuggestions(world).execute(base)).toEqual({
      ok: false,
      error: { code: 'no_standards' },
    });
    valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [fractions] }));
    expect(await new RequestStandardSuggestions(world).execute(base)).toEqual({
      ok: false,
      error: { code: 'no_questions' },
    });
  });

  it('needs AI access', async () => {
    const world = makeWorld();
    const s = await quiz(world);
    advanceDays(world, 8);

    expect(await new RequestStandardSuggestions(world).execute(s.base)).toEqual({
      ok: false,
      error: { code: 'subscription_required' },
    });
  });

  it('keeps it to the class’s teacher; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await quiz(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;

    expect(
      await new RequestStandardSuggestions(world).execute({
        ...s.base,
        actor: colleagueOf(s.actor),
      }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(
      await new RequestStandardSuggestions(world).execute({ ...s.base, actor: outsider }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(
      await new ApproveStandardSuggestions(world).execute({
        ...s.base,
        actor: outsider,
        tags: { q1: [fractions] },
      }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });

    const job = valueOf(await new RequestStandardSuggestions(world).execute(s.base));
    valueOf(await runJob(world));
    expect(
      await new GetStandardSuggestions(world).execute({ actor: outsider, jobId: job.id }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });

  it('a failed draft fails the job', async () => {
    const world = {
      ...makeWorld(),
      standardsSuggester: new FakeStandardsSuggester('ai_unavailable'),
    };
    const s = await quiz(world);
    valueOf(await new RequestStandardSuggestions(world).execute(s.base));

    expect(await runJob(world)).toEqual({ ok: false, error: { code: 'ai_unavailable' } });
  });
});
