import { describe, expect, it } from 'vitest';
import type { QuestionId, SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  CreatePlan,
  GetAssignmentStandards,
  SaveQuestions,
  SetAssignmentStandards,
  TagQuestionStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const outsider = aUser({ id: 'u-9' as UserId, schoolId: 'school-9' as SchoolId, email: 'o@x.edu' });
const fractions = 'CCSS.Math.Content.4.NF.A.1';

async function taggedSetup() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const assignment = await setup.assign('Fractions quiz', 'Pruebas cortas', 20);
  const base = { actor: setup.actor, classId: setup.cls.id, assignmentId: assignment.id };
  valueOf(
    await new CreatePlan(world).execute({
      actor: setup.actor,
      classId: setup.cls.id,
      body: {
        kind: 'weekly',
        weeks: [
          {
            weekStart: '2026-11-02',
            standards: [fractions],
            domainStandards: { other: ['4.N.1.1'] },
          },
        ],
      },
    }),
  );
  return { world, setup, base };
}

describe('assignment standards', () => {
  it('suggests the codes planned for the class and keeps the ones the teacher picks', async () => {
    const { world, base } = await taggedSetup();
    const get = new GetAssignmentStandards(world);

    const before = valueOf(await get.execute(base));
    expect(before.standards).toEqual([]);
    expect(before.suggestions.map((s) => s.code)).toEqual([fractions, '4.N.1.1']);
    expect(before.suggestions.map((s) => s.source)).toEqual(['common_core', 'puerto_rico']);

    valueOf(
      await new SetAssignmentStandards(world).execute({
        ...base,
        standards: [fractions, 'MY.CODE.1'],
      }),
    );

    const after = valueOf(await get.execute(base));
    expect(after.standards).toEqual([
      expect.objectContaining({ code: fractions, source: 'common_core' }),
      { code: 'MY.CODE.1', source: 'typed', description: null },
    ]);
    expect(after.suggestions.map((s) => s.code)).toEqual(['4.N.1.1']);
  });

  it('refuses codes that break the rules', async () => {
    const { world, base } = await taggedSetup();

    expect(
      await new SetAssignmentStandards(world).execute({ ...base, standards: ['4 NF'] }),
    ).toEqual({ ok: false, error: { field: 'standards', code: 'invalid_format' } });
  });

  it('lets a school admin see them, but not another teacher or another school', async () => {
    const { world, setup, base } = await taggedSetup();

    expect(
      (
        await new GetAssignmentStandards(world).execute({
          ...base,
          actor: colleagueOf(setup.actor, 'school_admin'),
        })
      ).ok,
    ).toBe(true);
    expect(
      await new SetAssignmentStandards(world).execute({
        ...base,
        actor: colleagueOf(setup.actor),
        standards: [fractions],
      }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await new GetAssignmentStandards(world).execute({ ...base, actor: outsider })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
    expect(
      await new SetAssignmentStandards(world).execute({
        ...base,
        actor: outsider,
        standards: [fractions],
      }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });
});

describe('standards per question', () => {
  async function withQuestions() {
    const tagged = await taggedSetup();
    const { world, base } = tagged;
    valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [fractions] }));
    valueOf(
      await new SaveQuestions(world).execute({
        ...base,
        questions: [
          { id: 'q1' as QuestionId, type: 'true_false', prompt: '1/2 = 2/4?', answer: true },
          { id: 'q2' as QuestionId, type: 'true_false', prompt: '1/3 > 1/2?', answer: false },
        ],
      }),
    );
    return tagged;
  }

  it('tags each question with the standards it tests; a typed code joins the assignment', async () => {
    const { world, base } = await withQuestions();

    const saved = valueOf(
      await new TagQuestionStandards(world).execute({
        ...base,
        tags: { q1: [fractions], q2: [fractions, 'MY.CODE.1'] },
      }),
    );

    expect(saved.questions.map((q) => q.standards)).toEqual([
      [fractions],
      [fractions, 'MY.CODE.1'],
    ]);
    const found = await world.assignments.findById(saved.schoolId, saved.id);
    expect(found?.standards).toEqual([fractions, 'MY.CODE.1']);
    expect(found?.questions[1]?.standards).toEqual([fractions, 'MY.CODE.1']);
  });

  it('keeps the tags when the questions are saved again without changing them', async () => {
    const { world, base } = await withQuestions();
    const tagged = valueOf(
      await new TagQuestionStandards(world).execute({ ...base, tags: { q1: [fractions] } }),
    );

    const again = valueOf(
      await new SaveQuestions(world).execute({ ...base, questions: tagged.questions }),
    );

    expect(again.questions[0]?.standards).toEqual([fractions]);
  });

  it('names the question whose codes break a rule', async () => {
    const { world, base } = await withQuestions();

    expect(
      await new TagQuestionStandards(world).execute({ ...base, tags: { q2: ['4 NF'] } }),
    ).toEqual({ ok: false, error: { field: 'questions.1.standards', code: 'invalid_format' } });
  });

  it('refuses another teacher and another school', async () => {
    const { world, setup, base } = await withQuestions();
    const tags = { q1: [fractions] };

    expect(
      await new TagQuestionStandards(world).execute({
        ...base,
        actor: colleagueOf(setup.actor),
        tags,
      }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(
      await new TagQuestionStandards(world).execute({ ...base, actor: outsider, tags }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });
});
