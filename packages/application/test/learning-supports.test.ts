import { describe, expect, it } from 'vitest';
import { noStudentTools, type StudentId } from '@thp/domain';
import {
  GetSchoolOverview,
  GetStudentTools,
  IssueLinks,
  ListClassSupports,
  SetSpokenAnswers,
  SetStudentSupports,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };

/** A preview school's class whose students have links; Ana has supports, Ben has none. */
async function supportedClass(world: World, options: { preview?: boolean } = {}) {
  const setup = await gradedClass(world);
  const school = await world.schools.findById(setup.actor.schoolId);
  if (school === null) throw new Error('no school');
  await world.schools.save({ ...school, preview: options.preview ?? true });
  const issued = valueOf(
    await new IssueLinks(world).execute({ actor: setup.actor, classId: setup.cls.id }),
  );
  const tokenOf = (studentId: StudentId) =>
    issued.find((row) => row.student.id === studentId)?.token ?? '';
  const supports = (studentId: StudentId, chosen: string[]) =>
    new SetStudentSupports(world).execute({
      actor: setup.actor,
      classId: setup.cls.id,
      studentId,
      supports: chosen,
      interests: [],
    });
  valueOf(
    await supports(setup.ana.id, ['easy_font', 'calculator', 'one_at_a_time', 'spoken_answers']),
  );
  return { ...setup, anaToken: tokenOf(setup.ana.id), benToken: tokenOf(setup.ben.id), supports };
}

describe('the tools a student’s link opens', () => {
  it('opens the tools the teacher chose for that student, and none for another', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);

    const ana = valueOf(await new GetStudentTools(world).execute({ key: { token: s.anaToken } }));
    expect(ana?.display.easyFont).toBe(true);
    expect(ana).toMatchObject({ calculator: true, oneAtATime: true, numberLine: false });

    const ben = valueOf(await new GetStudentTools(world).execute({ key: { token: s.benToken } }));
    expect(ben).toEqual(noStudentTools);
  });

  it('lets a student speak answers only once whoever runs the school turns that on', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);
    const tools = () => new GetStudentTools(world).execute({ key: { token: s.anaToken } });

    expect(valueOf(await tools())?.spokenAnswers).toBe(false);
    valueOf(await new SetSpokenAnswers(world).execute({ actor: s.actor, on: true }));
    expect(valueOf(await tools())?.spokenAnswers).toBe(true);
  });

  it('shows no tools at all in a school outside the 2.0 preview', async () => {
    const world = makeWorld();
    const s = await supportedClass(world, { preview: false });
    expect(
      valueOf(await new GetStudentTools(world).execute({ key: { token: s.anaToken } })),
    ).toBeNull();
  });

  it('finds nothing for a link that does not work', async () => {
    const world = makeWorld();
    await supportedClass(world);
    expect(await new GetStudentTools(world).execute({ key: { token: 'nope' } })).toEqual(notFound);
  });
});

describe('the school’s spoken-answers switch', () => {
  it('is off at first, shown in the overview, and its changes are logged', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);
    const overview = async () =>
      valueOf(await new GetSchoolOverview(world).execute({ actor: s.actor }));
    expect((await overview()).spokenAnswers).toBe(false);

    expect(await new SetSpokenAnswers(world).execute({ actor: s.actor, on: true })).toEqual({
      ok: true,
      value: true,
    });
    expect((await overview()).spokenAnswers).toBe(true);
    valueOf(await new SetSpokenAnswers(world).execute({ actor: s.actor, on: false }));

    const events = await world.auditLog.listForSchool(s.actor.schoolId, 20);
    expect(
      events
        .map((event) => event.action)
        .filter((action) => action.startsWith('school_spoken_answers'))
        .sort(),
    ).toEqual(['school_spoken_answers_turned_off', 'school_spoken_answers_turned_on']);
  });

  it('can be changed only by whoever runs the school', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);
    expect(
      await new SetSpokenAnswers(world).execute({ actor: colleagueOf(s.actor), on: true }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect((await world.schools.findById(s.actor.schoolId))?.spokenAnswers).toBe(false);
  });
});

describe('the roster’s supports marker', () => {
  it('lists each student’s supports for the class’s teacher, and only students with some', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);
    const marked = valueOf(
      await new ListClassSupports(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    expect(marked).toEqual({
      [s.ana.id]: ['easy_font', 'spoken_answers', 'calculator', 'one_at_a_time'],
    });
  });

  it('is refused to another teacher, and not found for another school', async () => {
    const world = makeWorld();
    const s = await supportedClass(world);
    expect(
      await new ListClassSupports(world).execute({
        actor: colleagueOf(s.actor),
        classId: s.cls.id,
      }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    const other = await gradedClass(world, 'other@school.edu');
    expect(
      await new ListClassSupports(world).execute({ actor: other.actor, classId: s.cls.id }),
    ).toEqual(notFound);
  });
});
