import { describe, expect, it } from 'vitest';
import { ok, type SchoolId, type User } from '@thp/domain';
import {
  aWeeklyDraft,
  FakeContentWriter,
  FakeGameWriter,
  FakeLessonPlanDrafter,
} from '@thp/testing';
import {
  CheckSchoolStandards,
  CreatePlan,
  ExportSchoolData,
  GameDraftHandler,
  GenerationHandler,
  GetDraftedPlan,
  GetSchoolStandards,
  JobHandlerRegistry,
  LessonPlanDraftHandler,
  ListPlannedStandards,
  RemoveSchoolStandards,
  RequestGameDraft,
  RequestGeneration,
  RequestLessonPlanDraft,
  RunNextJob,
  SaveSchoolStandards,
  UpdateSchoolDetails,
} from '../src/index.ts';
import { colleagueOf, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const words = {
  subjects: { Religión: 'religion', Religion: 'religion' },
  categories: { Lectura: 'reading', Reading: 'reading' },
} as const;
const csv = [
  'Código,Descripción,Materia,Grado,Categoría',
  'REL.3.1,"Reconoce los sacramentos, y los explica",Religión,3,',
  'REL.3.2,Lee relatos bíblicos,religion,3-5,Lectura',
].join('\n');

async function ownerOf(world: World): Promise<User> {
  return (await signedUp(world)).user;
}
const save = (world: World, actor: User, over: { text?: string; allowed?: boolean } = {}) =>
  new SaveSchoolStandards(world).execute({
    actor,
    name: 'Religión Riverside',
    text: csv,
    words,
    allowed: true,
    ...over,
  });
const listOf = (world: World, actor: User) => new GetSchoolStandards(world).execute({ actor });

async function runAll(
  world: World,
  handler: ConstructorParameters<typeof JobHandlerRegistry>[0][number],
) {
  const run = new RunNextJob({ jobs: world.jobs, handlers: new JobHandlerRegistry([handler]) });
  while ((await run.execute()) !== 'idle') {
    // until the queue is empty
  }
}

describe('a school’s own standards list', () => {
  it('is saved with who confirmed the school may use it, and logged', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));

    const { list, canManage, confirmedBy } = await listOf(world, actor);
    expect(canManage).toBe(true);
    expect(confirmedBy).toBe(actor.name);
    expect(list?.standards).toEqual([
      {
        code: 'REL.3.1',
        description: 'Reconoce los sacramentos, y los explica',
        subject: 'religion',
        grades: ['3'],
        category: null,
      },
      {
        code: 'REL.3.2',
        description: 'Lee relatos bíblicos',
        subject: 'religion',
        grades: ['3', '4', '5'],
        category: 'reading',
      },
    ]);
    const events = await world.auditLog.listForSchool(actor.schoolId, 10);
    expect(events.find((e) => e.action === 'standards_added')).toMatchObject({ count: 2 });
  });

  it('reads cells pasted from a spreadsheet, and semicolons', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    for (const separator of ['\t', ';']) {
      const text = [
        ['Code', 'Description', 'Subject', 'Grade'],
        ['REL.3.1', 'Sacraments, in order', 'Religion', 'K'],
      ]
        .map((cells) => cells.join(separator))
        .join('\r\n');
      const preview = valueOf(
        await new CheckSchoolStandards(world).execute({ actor, text, words }),
      );
      expect(preview).toMatchObject({ standards: 1, problems: 0 });
      expect(preview.rows[0]?.description).toBe('Sacraments, in order');
    }
  });

  it('shows every row’s problem before anything is saved', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    const text = `${csv}\nREL 9,Con espacio,Religión,3,\nREL.3.1,Otra,Religión,3,\nREL.4.1,Bien,Cocina,4,`;
    const preview = valueOf(await new CheckSchoolStandards(world).execute({ actor, text, words }));
    expect(preview.rows.map((row) => [row.line, row.problem])).toEqual([
      [2, null],
      [3, null],
      [4, 'code_spaces'],
      [5, 'repeated'],
      [6, 'subject_unknown'],
    ]);
    expect(preview.problems).toBe(3);
    expect(await save(world, actor, { text })).toMatchObject({
      ok: false,
      error: { field: 'rows', code: 'invalid_format' },
    });
    expect((await listOf(world, actor)).list).toBeNull();
  });

  it('refuses a list without its columns, and one nobody confirmed', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    expect(await save(world, actor, { text: 'Code,Description\nA.1,Text' })).toMatchObject({
      ok: false,
      error: { code: 'csv_missing_columns', columns: ['subject', 'grade'] },
    });
    expect(await save(world, actor, { text: '' })).toMatchObject({
      ok: false,
      error: { code: 'csv_empty' },
    });
    expect(await save(world, actor, { allowed: false })).toMatchObject({
      ok: false,
      error: { field: 'allowed', code: 'required' },
    });
  });

  it('is changed only by the school’s admins and account owner, and read by its teachers', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const teacher = colleagueOf(actor);
    const forbidden = { ok: false, error: { code: 'forbidden' } };
    expect(await save(world, teacher)).toEqual(forbidden);
    expect(await new RemoveSchoolStandards(world).execute({ actor: teacher })).toEqual(forbidden);
    expect(
      await new CheckSchoolStandards(world).execute({ actor: teacher, text: csv, words }),
    ).toEqual(forbidden);
    const seen = await listOf(world, teacher);
    expect(seen.canManage).toBe(false);
    expect(seen.list?.standards).toHaveLength(2);
  });

  it('never reaches another school', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const outsider = { ...actor, id: 'u-9', schoolId: 'school-9' as SchoolId } as User;
    expect((await listOf(world, outsider)).list).toBeNull();
    const writer = new FakeContentWriter(ok('# Hoja'));
    const handler = new GenerationHandler({ ...world, writer });
    await handler.handle({
      id: 'job-9',
      schoolId: outsider.schoolId,
      ownerId: outsider.id,
      payload: { type: 'worksheet', subject: 'religion', grade: '3', topic: 'X', language: 'es' },
    } as Parameters<typeof handler.handle>[0]);
    expect(writer.requests[0]?.book?.lists.own).toBeUndefined();
  });

  it('can be the main list once added, and removing it goes back to Common Core', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    const choose = () =>
      new UpdateSchoolDetails(world).execute({
        actor,
        schoolId: actor.schoolId,
        details: { name: 'Riverside', standardsList: 'own' },
      });
    expect(await choose()).toMatchObject({ ok: false, error: { field: 'standardsList' } });
    valueOf(await save(world, actor));
    expect(valueOf(await choose()).standardsList).toBe('own');

    valueOf(await new RemoveSchoolStandards(world).execute({ actor }));
    expect((await world.schools.findById(actor.schoolId))?.standardsList).toBe('common_core');
    expect((await listOf(world, actor)).list).toBeNull();
    expect(await new RemoveSchoolStandards(world).execute({ actor })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('is in the school’s data download', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const data = valueOf(await new ExportSchoolData(world).execute({ actor }));
    expect(data.standards[0]).toMatchObject({
      list: 'Religión Riverside',
      code: 'REL.3.1',
      grades: ['3'],
    });
  });
});

describe('the AI and a school’s own list', () => {
  const asked = {
    subject: 'religion',
    grade: '3',
    topic: 'Los sacramentos',
    language: 'es',
    standardsList: 'own',
  };

  it('gets the school’s codes for a plan, and the plan opens with them in their categories', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const drafter = new FakeLessonPlanDrafter(
      ok(aWeeklyDraft({ standards: ['REL.3.1', 'REL.3.2'] })),
    );
    const job = valueOf(
      await new RequestLessonPlanDraft(world).execute({
        actor,
        kind: 'weekly',
        start: '2027-01-04',
        ...asked,
      }),
    );
    await runAll(world, new LessonPlanDraftHandler({ ...world, drafter }));
    const sent = drafter.requests[0]?.book?.lists.own;
    expect(sent?.codesFor('religion', '3').map((s) => s.code)).toEqual(['REL.3.1', 'REL.3.2']);

    const drafted = valueOf(await new GetDraftedPlan(world).execute({ actor, jobId: job.id }));
    expect(drafted.body.kind === 'weekly' && drafted.body.weeks[0]).toMatchObject({
      standards: [],
      domainStandards: { other: ['REL.3.1'], reading: ['REL.3.2'] },
    });
    expect(drafted.asked?.standardsList).toBe('own');
    valueOf(await new CreatePlan(world).execute({ actor, title: 'x', body: drafted.body }));
  });

  it('gets them for materials and games too', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const writer = new FakeContentWriter(ok('# Hoja\n\nStandard: REL.3.1'));
    valueOf(await new RequestGeneration(world).execute({ actor, type: 'worksheet', ...asked }));
    await runAll(world, new GenerationHandler({ ...world, writer }));
    expect(writer.requests[0]?.book?.lists.own?.name).toBe('Religión Riverside');

    const gameWriter = new FakeGameWriter();
    valueOf(await new RequestGameDraft(world).execute({ actor, kind: 'questions', ...asked }));
    await runAll(world, new GameDraftHandler({ ...world, gameWriter }));
    expect(gameWriter.requests[0]?.book?.describe('REL.3.2').description).toBe(
      'Lee relatos bíblicos',
    );
  });

  it('describes the school’s codes wherever teachers see them', async () => {
    const world = makeWorld();
    const actor = await ownerOf(world);
    valueOf(await save(world, actor));
    const { describe: describeCode } = await import('../src/index.ts').then(({ schoolBook }) =>
      schoolBook(world, actor.schoolId),
    );
    expect(describeCode('REL.3.1')).toMatchObject({ source: 'own' });
    expect(await new ListPlannedStandards(world).execute({ actor })).toEqual([]);
  });
});
