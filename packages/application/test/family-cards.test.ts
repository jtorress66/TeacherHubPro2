import { describe, expect, it } from 'vitest';
import { describeStandard, type StudentId } from '@thp/domain';
import { FakeFamilyCardWriter, FakeMessageTranslator } from '@thp/testing';
import {
  FamilyCardHandler,
  familyCardJobKind,
  GetFamilyCard,
  IssuePortalLink,
  JobHandlerRegistry,
  ListApprovals,
  ListFamilyCards,
  OpenFamilyPortal,
  RequestFamilyCard,
  RequestFamilyCardTranslations,
  RunNextJob,
  ShareFamilyCard,
  StopSharingFamilyCard,
  TranslateFamilyCardHandler,
  UpdateFamilyCard,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { groupedClass, nf } from './support-plan-class.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

/** Runs every queued job the way the worker does. */
async function runJobs(
  world: World,
  writer = world.familyCardWriter,
  translator = world.messageTranslator,
) {
  const run = new RunNextJob({
    jobs: world.jobs,
    handlers: new JobHandlerRegistry([
      new FamilyCardHandler({ ...world, familyCardWriter: writer }),
      new TranslateFamilyCardHandler({ ...world, messageTranslator: translator }),
    ]),
  });
  while ((await run.execute()) !== 'idle');
}

/** A class whose Ana and Ben need reteaching on nf; Ana's family reads Chinese. */
async function cardClass(world: World, email?: string) {
  const s = await groupedClass(world, email);
  const ana = await world.students.findById(s.actor.schoolId, s.ana.id);
  if (ana === null) throw new Error('no Ana');
  await world.students.save({ ...ana, familyLanguage: 'zh' });
  const ref = { actor: s.actor, classId: s.cls.id, standard: nf };
  return { ...s, ref };
}

async function drafted(world: World, email?: string) {
  const s = await cardClass(world, email);
  valueOf(await new RequestFamilyCard(world).execute(s.ref));
  await runJobs(world);
  return s;
}

const cardOf = async (world: World, ref: Parameters<GetFamilyCard['execute']>[0]) => {
  const found = valueOf(await new GetFamilyCard(world).execute(ref)).card;
  if (found === null) throw new Error('no card');
  return found;
};

const edits = {
  title: 'Comparing fractions',
  meaning: 'Your child learns which of two fractions is bigger.',
  steps: ['Cut a sandwich into 4 and another into 8.', 'Ask which piece is bigger.'],
  minutes: 10,
};

async function portalFor(world: World, s: Awaited<ReturnType<typeof cardClass>>, id: StudentId) {
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({ actor: s.actor, classId: s.cls.id, studentId: id }),
  );
  const token = url.split('/p/')[1] ?? '';
  return valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' }));
}

async function turnOnPreview(world: World, s: Awaited<ReturnType<typeof cardClass>>) {
  const school = await world.schools.findById(s.actor.schoolId);
  if (school === null) throw new Error('no school');
  await world.schools.save({ ...school, preview: true });
}

describe('Family cards: the AI drafts a card for a standard', () => {
  it('sends only the standard, subject, grade and language, and keeps a hidden draft', async () => {
    const world = makeWorld();
    const s = await cardClass(world);

    const job = valueOf(await new RequestFamilyCard(world).execute(s.ref));
    expect(job.kind).toBe(familyCardJobKind);
    await runJobs(world);

    const [sent] = world.familyCardWriter.requests;
    expect(sent).toEqual({
      standard: { code: nf, description: describeStandard(nf).description },
      subject: null,
      grade: null,
      language: s.actor.language,
    });
    for (const hidden of ['Ana', 'Zayas', 'Acosta', s.ana.id, s.ben.id, 'Ciencias']) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }
    const found = valueOf(await new GetFamilyCard(world).execute(s.ref));
    expect(found).toMatchObject({
      cls: { id: s.cls.id },
      standard: { code: nf },
      languages: ['zh'],
      card: { title: `About ${nf}`, sharedAt: null, translations: null },
    });
  });

  it('refuses a standard the class has no results on, before any cost', async () => {
    const world = makeWorld();
    const s = await cardClass(world);
    expect(
      await new RequestFamilyCard(world).execute({ ...s.ref, standard: 'NOT.A.CODE' }),
    ).toEqual(notFound);
    expect(await world.jobs.claimNext([familyCardJobKind])).toBeNull();
  });

  it('needs AI access', async () => {
    const world = makeWorld();
    const s = await cardClass(world);
    advanceDays(world, 8);
    expect((await new RequestFamilyCard(world).execute(s.ref)).ok).toBe(false);
    expect(await world.jobs.claimNext([familyCardJobKind])).toBeNull();
  });

  it('keeps no card when the AI fails', async () => {
    const world = makeWorld();
    const s = await cardClass(world);
    valueOf(await new RequestFamilyCard(world).execute(s.ref));
    await runJobs(world, new FakeFamilyCardWriter('ai_unavailable'));
    expect(valueOf(await new GetFamilyCard(world).execute(s.ref)).card).toBeNull();
  });

  it('hides a shared card again when the AI drafts it anew', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await new ShareFamilyCard(world).execute(s.ref));
    valueOf(await new RequestFamilyCard(world).execute(s.ref));
    await runJobs(world);
    const cards = await world.familyCards.listByClass(s.actor.schoolId, s.cls.id);
    expect(cards).toHaveLength(1);
    expect(cards[0]?.sharedAt).toBeNull();
  });
});

describe('Family cards: the teacher edits, translates and shares', () => {
  it('saves the teacher’s words', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const card = valueOf(
      await new UpdateFamilyCard(world).execute({ ...s.ref, edits, translations: [] }),
    );
    expect(card).toMatchObject(edits);
    expect(await cardOf(world, s.ref)).toMatchObject(edits);
    expect(
      await new UpdateFamilyCard(world).execute({
        ...s.ref,
        edits: { ...edits, title: '' },
        translations: [],
      }),
    ).toMatchObject({ ok: false, error: { field: 'title', code: 'required' } });
  });

  it('drafts the card in each language the class’s families read, for the teacher to check', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await new UpdateFamilyCard(world).execute({ ...s.ref, edits, translations: [] }));

    const started = valueOf(await new RequestFamilyCardTranslations(world).execute(s.ref));
    expect(started.translations).toMatchObject({ status: 'running', languages: ['zh'] });
    await runJobs(world);

    const [sent] = world.messageTranslator.requests;
    expect(sent).toEqual({
      from: s.actor.language,
      to: 'zh',
      email: {
        subject: edits.title,
        body: `${edits.meaning}\n\n• ${edits.steps[0] ?? ''}\n• ${edits.steps[1] ?? ''}`,
      },
    });
    const card = await cardOf(world, s.ref);
    expect(card.translations).toMatchObject({
      status: 'ready',
      items: [
        {
          language: 'zh',
          title: `[zh] ${edits.title}`,
          meaning: `[zh] ${edits.meaning}`,
          steps: edits.steps,
        },
      ],
    });

    const checked = valueOf(
      await new UpdateFamilyCard(world).execute({
        ...s.ref,
        edits,
        translations: [{ language: 'zh', title: '比较分数', meaning: '比较。', steps: ['一'] }],
      }),
    );
    expect(checked.translations?.items[0]).toMatchObject({ title: '比较分数' });
  });

  it('records a failed translation so the teacher can try again', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await new RequestFamilyCardTranslations(world).execute(s.ref));
    await runJobs(
      world,
      world.familyCardWriter,
      new FakeMessageTranslator({ code: 'ai_unavailable' }),
    );
    expect((await cardOf(world, s.ref)).translations?.status).toBe('failed');
  });

  it('has nothing to translate when every family reads the teacher’s language', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const ana = await world.students.findById(s.actor.schoolId, s.ana.id);
    if (ana === null) throw new Error('no Ana');
    await world.students.save({ ...ana, familyLanguage: null });
    expect(await new RequestFamilyCardTranslations(world).execute(s.ref)).toMatchObject({
      ok: false,
      error: { field: 'languages', code: 'required' },
    });
  });

  it('shares the card with families and logs the approval by its standard, never a student', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const shared = valueOf(await new ShareFamilyCard(world).execute(s.ref));
    expect(shared.sharedAt).not.toBeNull();

    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]?.event).toMatchObject({
      action: 'ai_family_card_shared',
      targetId: shared.id,
      classId: s.cls.id,
    });
    expect(approvals.rows[0]?.item).toEqual({ kind: 'title', text: nf });

    const stopped = valueOf(await new StopSharingFamilyCard(world).execute(s.ref));
    expect(stopped.sharedAt).toBeNull();
  });

  it('lists the class’s cards for the skills page', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const cards = valueOf(
      await new ListFamilyCards(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    expect(cards.map((card) => card.standard)).toEqual([nf]);
  });
});

describe('Family cards on the family portal', () => {
  it('shows shared cards with the child’s progress from confirmed results', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    await turnOnPreview(world, s);
    expect((await portalFor(world, s, s.ana.id)).learning).toEqual([]);

    valueOf(await new ShareFamilyCard(world).execute(s.ref));
    const ana = await portalFor(world, s, s.ana.id);
    expect(ana.learning).toEqual([
      expect.objectContaining({
        progress: 'working_on_it',
        card: expect.objectContaining({ standard: nf }) as unknown,
      }),
    ]);
    // Cara has no confirmed results on the standard yet.
    expect((await portalFor(world, s, s.cara.id)).learning[0]?.progress).toBe('just_started');

    valueOf(await new StopSharingFamilyCard(world).execute(s.ref));
    expect((await portalFor(world, s, s.ana.id)).learning).toEqual([]);
  });

  it('shows no cards in a school without TeacherHubPro 2.0', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await new ShareFamilyCard(world).execute(s.ref));
    const school = await world.schools.findById(s.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save({ ...school, preview: false });
    expect((await portalFor(world, s, s.ana.id)).learning).toEqual([]);
  });
});

describe('Family cards: who can make and share them', () => {
  it('is for the class’s teacher or an admin; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const colleague = colleagueOf(s.actor);
    const calls = (actor: typeof s.actor) => [
      new RequestFamilyCard(world).execute({ ...s.ref, actor }),
      new GetFamilyCard(world).execute({ ...s.ref, actor }),
      new UpdateFamilyCard(world).execute({ ...s.ref, actor, edits, translations: [] }),
      new RequestFamilyCardTranslations(world).execute({ ...s.ref, actor }),
      new ShareFamilyCard(world).execute({ ...s.ref, actor }),
      new StopSharingFamilyCard(world).execute({ ...s.ref, actor }),
      new ListFamilyCards(world).execute({ actor, classId: s.cls.id }),
    ];
    for (const result of await Promise.all(calls(colleague))) expect(result).toEqual(forbidden);
    for (const result of await Promise.all(calls(outsider))) expect(result).toEqual(notFound);
    expect(
      (
        await new ShareFamilyCard(world).execute({
          ...s.ref,
          actor: colleagueOf(s.actor, 'school_admin'),
        })
      ).ok,
    ).toBe(true);
  });

  it('finds no card that has not been drafted', async () => {
    const world = makeWorld();
    const s = await cardClass(world);
    expect(await new ShareFamilyCard(world).execute(s.ref)).toEqual(notFound);
    expect(
      await new UpdateFamilyCard(world).execute({ ...s.ref, edits, translations: [] }),
    ).toEqual(notFound);
  });
});
