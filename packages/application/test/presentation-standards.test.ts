import { describe, expect, it } from 'vitest';
import type { ClassId, PresentationId, SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  ChooseClassMap,
  CreateClass,
  CreatePresentation,
  GetClassMap,
  GetPresentation,
  GetStandardsCoverage,
  SetPresentationStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const timeZone = 'America/Puerto_Rico';
const notFound = { ok: false, error: { code: 'not_found' } };
const outsider = aUser({ id: 'u-9' as UserId, schoolId: 'school-9' as SchoolId, email: 'o@x.edu' });

async function setUp() {
  const world = makeWorld();
  const { actor, cls } = await gradedClass(world);
  const deck = valueOf(await new CreatePresentation(world).execute({ actor, name: 'Fractions' }));
  const choose = (
    input: Partial<Parameters<SetPresentationStandards['execute']>[0]> = {},
  ): ReturnType<SetPresentationStandards['execute']> =>
    new SetPresentationStandards(world).execute({
      actor,
      presentationId: deck.id,
      standards: [fractions],
      classIds: [cls.id],
      ...input,
    });
  const row = async () => {
    const view = valueOf(
      await new GetClassMap(world).execute({ actor, classId: cls.id, timeZone }),
    );
    return view.chosen?.map.rows.find((r) => r.standard.code === fractions);
  };
  valueOf(
    await new ChooseClassMap(world).execute({
      actor,
      classId: cls.id,
      choice: { standardsList: 'common_core', subject: 'math', grade: '4' },
    }),
  );
  return { world, actor, cls, deck, choose, row };
}

describe('a presentation’s standards', () => {
  it('count as planned on the map and coverage of the classes the teacher chose', async () => {
    const { world, actor, cls, choose, row } = await setUp();
    expect(await row()).toMatchObject({ presentations: 0, planned: false });
    valueOf(await choose());
    expect(await row()).toMatchObject({ presentations: 1, planned: true, taughtOn: null });
    const coverage = valueOf(
      await new GetStandardsCoverage(world).execute({ actor, classId: cls.id }),
    );
    expect(coverage.rows).toMatchObject([{ standard: { code: fractions }, presentations: 1 }]);
    valueOf(await choose({ classIds: [] }));
    expect(await row()).toMatchObject({ presentations: 0, planned: false });
  });

  it('do not count for a class the teacher did not choose', async () => {
    const { world, actor, choose, row } = await setUp();
    const other = valueOf(
      await new CreateClass(world).execute({ actor, details: { name: 'Arte 4' } }),
    );
    valueOf(await choose({ classIds: [other.id] }));
    expect(await row()).toMatchObject({ planned: false });
  });

  it('take only classes the teacher manages', async () => {
    const { world, actor, deck, choose } = await setUp();
    expect(await choose({ classIds: ['class-made-up' as ClassId] })).toEqual(notFound);
    const colleague = colleagueOf(actor);
    const mine = valueOf(
      await new CreatePresentation(world).execute({ actor: colleague, name: 'Theirs' }),
    );
    const refused = await choose({ actor: colleague, presentationId: mine.id });
    expect(refused).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(
      valueOf(await new GetPresentation(world).execute({ actor, presentationId: deck.id })),
    ).toMatchObject({ standards: [], classIds: [] });
  });

  it('are the owner’s to change: not a colleague’s, not another school’s', async () => {
    const { actor, choose } = await setUp();
    expect((await choose({ actor: colleagueOf(actor), classIds: [] })).ok).toBe(false);
    expect(await choose({ actor: outsider, classIds: [] })).toEqual(notFound);
    expect(await choose({ presentationId: 'nope' as PresentationId })).toEqual(notFound);
  });

  it('are refused, and nothing is saved, when a code is not a code', async () => {
    const { choose, row } = await setUp();
    expect(await choose({ standards: ['two words'] })).toMatchObject({
      error: { field: 'standards' },
    });
    expect(await row()).toMatchObject({ planned: false });
  });
});
