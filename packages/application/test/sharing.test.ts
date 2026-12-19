import { describe, expect, it } from 'vitest';
import type {
  ClassId,
  GameContent,
  GameId,
  ShareDetailsInput,
  LessonPlanId,
  ProjectId,
  RubricId,
  SharedResource,
  SharedResourceId,
  User,
  UserId,
} from '@thp/domain';
import { aGame, aLessonPlan, aProject, aRubric, aUser } from '@thp/testing';
import {
  BrowseLibrary,
  CopySharedResource,
  GetAdminLibrary,
  GetSharedResource,
  ModerateShare,
  PrepareShare,
  ReportSharedResource,
  ShareResource,
  StopSharing,
  type AdminShareAction,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const timeZone = 'America/Puerto_Rico';
const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

const details = (overrides: Partial<ShareDetailsInput> = {}): ShareDetailsInput => ({
  title: 'Fractions week',
  summary: 'Five days on naming fractions.',
  subject: 'math',
  grade: '3',
  language: 'en',
  audience: 'school',
  confirmed: true,
  ...overrides,
});

/**
 * School A: a teacher (Ana López) with a class of Ana Zayas, Ben Acosta and Cara Morales, her
 * plan, game, rubric and project, and a colleague. School B: a teacher. And a super admin.
 */
async function library() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const author = setup.actor;
  const colleague = colleagueOf(author);
  await world.users.save(colleague);
  const other = (await signedUp(world, 'cy@other.edu')).user;
  const otherClass = (await gradedClass(world, 'dee@third.edu')).cls;
  const admin = aUser({
    id: 'super-1' as UserId,
    schoolId: other.schoolId,
    email: 'owner@thp.test',
    role: 'super_admin',
  });
  const plan = aLessonPlan({ schoolId: author.schoolId, teacherId: author.id });
  const game = aGame({ schoolId: author.schoolId, teacherId: author.id });
  const rubric = aRubric({ schoolId: author.schoolId, teacherId: author.id });
  const project = aProject({
    schoolId: author.schoolId,
    classId: setup.cls.id,
    ownerId: author.id,
  });
  await world.lessonPlans.save(plan);
  await world.games.save(game);
  await world.rubrics.save(rubric);
  await world.projects.save(project);
  const share = async (
    kind: 'plan' | 'game' | 'rubric' | 'project',
    sourceId: string,
    overrides: Partial<ShareDetailsInput> = {},
    actor: User = author,
  ) =>
    valueOf(
      await new ShareResource(world).execute({
        actor,
        kind,
        sourceId,
        details: details(overrides),
      }),
    );
  const shared = async (...args: Parameters<typeof share>): Promise<SharedResource> => {
    const outcome = await share(...args);
    if (outcome.status !== 'shared') throw new Error(JSON.stringify(outcome));
    return outcome.resource;
  };
  const browse = (actor: User, filter = {}) =>
    new BrowseLibrary(world).execute({ actor, filter, order: 'newest' });
  const open = (actor: User, id: SharedResourceId) =>
    new GetSharedResource(world).execute({ actor, id });
  const copy = (actor: User, id: SharedResourceId, classId: ClassId | null = null) =>
    new CopySharedResource(world).execute({ actor, id, classId, timeZone });
  const moderate = (
    action: AdminShareAction,
    id: SharedResourceId,
    note: string | null = null,
    actor: User = admin,
  ) => new ModerateShare(world).execute({ actor, id, action, note });
  return {
    world,
    author,
    colleague,
    other,
    otherClass,
    admin,
    cls: setup.cls,
    plan,
    game,
    rubric,
    project,
    share,
    shared,
    browse,
    open,
    copy,
    moderate,
  };
}

const actions = (world: World) => world.auditLog.events.map((e) => e.action);

describe('the share form', () => {
  it("starts from the teacher's own work and finds nothing to remove", async () => {
    const { world, author, rubric } = await library();
    const form = valueOf(
      await new PrepareShare(world).execute({ actor: author, kind: 'rubric', sourceId: rubric.id }),
    );
    expect(form).toMatchObject({
      title: 'Lab report',
      subject: 'science',
      grade: '6',
      language: author.language,
      audience: 'school',
      existing: null,
      hasPictures: false,
      findings: [],
    });
  });

  it("opens only the teacher's own work", async () => {
    const { world, colleague, other, plan } = await library();
    for (const actor of [colleague, other]) {
      expect(
        await new PrepareShare(world).execute({ actor, kind: 'plan', sourceId: plan.id }),
      ).toEqual(notFound);
    }
  });

  it("lists roster names and contact details in the work, and says a game's pictures stay out", async () => {
    const { world, author } = await library();
    const content: GameContent = {
      kind: 'questions',
      items: [
        { prompt: 'Zayas has 3 apples', options: ['3', '4'], answer: 0 },
        { prompt: 'Email ana@home.com', options: ['yes', 'no'], answer: 0 },
        {
          prompt: 'Which shape?',
          options: ['Circle', 'Square'],
          answer: 0,
          picture: { id: 'pic-1', alt: 'A circle' },
        },
      ],
    };
    const game = aGame({
      id: 'game-2' as GameId,
      schoolId: author.schoolId,
      teacherId: author.id,
      content,
    });
    await world.games.save(game);
    const form = valueOf(
      await new PrepareShare(world).execute({ actor: author, kind: 'game', sourceId: game.id }),
    );
    expect(form.hasPictures).toBe(true);
    expect(form.findings).toEqual([
      { kind: 'student_name', text: 'Zayas' },
      { kind: 'email', text: 'ana@home.com' },
    ]);
  });
});

describe('sharing with the school', () => {
  it('shows the share to colleagues right away, never to another school', async () => {
    const { world, author, colleague, other, plan, shared, browse, open } = await library();
    const resource = await shared('plan', plan.id);
    expect(resource.status).toBe('shared');
    expect((await browse(colleague)).results).toEqual([
      { resource, author: author.name, own: false },
    ]);
    expect((await browse(author)).mine).toEqual([resource]);
    expect((await browse(other)).results).toEqual([]);
    expect(await open(other, resource.id)).toEqual(notFound);
    expect(valueOf(await open(colleague, resource.id)).canReport).toBe(true);
    expect(actions(world)).toContain('resource_shared');
  });

  it('refuses to share while the work names a student or holds contact details', async () => {
    const { world, author, plan, share, browse } = await library();
    expect(await share('plan', plan.id, { summary: 'Ben Acosta reads first.' })).toEqual({
      status: 'blocked',
      findings: [
        { kind: 'student_name', text: 'Ben' },
        { kind: 'student_name', text: 'Acosta' },
      ],
    });
    expect(await share('plan', plan.id, { title: 'Call 787-555-0123' })).toMatchObject({
      status: 'blocked',
    });
    expect((await browse(author)).mine).toEqual([]);
    expect(actions(world)).not.toContain('resource_shared');
  });

  it('checks the details and the confirmation', async () => {
    const { world, author, plan } = await library();
    expect(
      await new ShareResource(world).execute({
        actor: author,
        kind: 'plan',
        sourceId: plan.id,
        details: details({ confirmed: false }),
      }),
    ).toEqual({ ok: false, error: { field: 'confirmed', code: 'required' } });
  });

  it('keeps one share per piece of work, updated when shared again', async () => {
    const { world, author, plan, shared, browse } = await library();
    const first = await shared('plan', plan.id);
    const again = await shared('plan', plan.id, { title: 'Fractions, updated' });
    expect(again.id).toBe(first.id);
    expect((await browse(author)).mine.map((r) => r.title)).toEqual(['Fractions, updated']);
    const form = valueOf(
      await new PrepareShare(world).execute({ actor: author, kind: 'plan', sourceId: plan.id }),
    );
    expect(form.existing?.id).toBe(first.id);
    expect(form.title).toBe('Fractions, updated');
  });
});

describe('sharing with every teacher', () => {
  it('waits for the super admin, then shows the author by first name and initial', async () => {
    const { author, colleague, other, plan, shared, browse, open, moderate } = await library();
    const pending = await shared('plan', plan.id, { audience: 'network' });
    expect(pending.status).toBe('pending');
    expect((await browse(other)).results).toEqual([]);
    expect((await browse(colleague)).results).toEqual([]);
    expect(await open(other, pending.id)).toEqual(notFound);
    expect(valueOf(await open(author, pending.id)).resource.status).toBe('pending');

    const approved = valueOf(await moderate('approve', pending.id));
    expect(approved.status).toBe('shared');
    const [card] = (await browse(other)).results;
    expect(card?.author).toBe('Ana L.');
    expect(card?.author).not.toContain('López');
    expect((await browse(colleague)).results[0]?.author).toBe('Ana López');
  });

  it('goes back for review when shared again', async () => {
    const { plan, shared, moderate } = await library();
    const pending = await shared('plan', plan.id, { audience: 'network' });
    valueOf(await moderate('approve', pending.id));
    expect((await shared('plan', plan.id, { audience: 'network' })).status).toBe('pending');
  });

  it('declines with a reason the teacher sees', async () => {
    const { author, plan, shared, moderate, browse } = await library();
    const pending = await shared('plan', plan.id, { audience: 'network' });
    expect(await moderate('decline', pending.id)).toEqual({
      ok: false,
      error: { field: 'note', code: 'required' },
    });
    valueOf(await moderate('decline', pending.id, 'Add the answer key'));
    expect((await browse(author)).mine[0]).toMatchObject({
      status: 'declined',
      reviewNote: 'Add the answer key',
    });
  });
});

describe('copies', () => {
  it("makes a plan the copying teacher's own, for this week, and counts it", async () => {
    const { world, other, plan, shared, copy, moderate, browse } = await library();
    const resource = await shared('plan', plan.id, { audience: 'network' });
    valueOf(await moderate('approve', resource.id));
    const made = valueOf(await copy(other, resource.id));
    expect(made.kind).toBe('plan');
    const mine = await world.lessonPlans.findById(other.schoolId, made.id as LessonPlanId);
    expect(mine).toMatchObject({ teacherId: other.id, classId: null, folderId: null });
    expect(mine?.body.kind === 'weekly' && mine.body.weeks[0]?.weekStart).toBe('2026-08-31');
    expect((await browse(other)).results[0]?.resource.copies).toBe(1);
    expect(world.auditLog.events.find((e) => e.action === 'resource_copied')).toMatchObject({
      schoolId: other.schoolId,
      actorId: other.id,
      targetId: made.id,
    });
  });

  it('makes a game and a rubric with no class', async () => {
    const { world, colleague, game, rubric, shared, copy } = await library();
    const sharedGame = await shared('game', game.id, { title: 'Planets' });
    const madeGame = valueOf(await copy(colleague, sharedGame.id));
    expect(await world.games.findById(colleague.schoolId, madeGame.id as GameId)).toMatchObject({
      teacherId: colleague.id,
      classId: null,
      title: 'Planets',
    });
    const sharedRubric = await shared('rubric', rubric.id, { title: 'Lab report' });
    const madeRubric = valueOf(await copy(colleague, sharedRubric.id));
    expect(
      await world.rubrics.findById(colleague.schoolId, madeRubric.id as RubricId),
    ).toMatchObject({ teacherId: colleague.id, title: 'Lab report' });
  });

  it("makes a draft project in one of the teacher's own classes only", async () => {
    const { world, author, colleague, cls, project, shared, copy } = await library();
    const resource = await shared('project', project.id, { title: 'Corner store' });
    expect(await copy(colleague, resource.id)).toEqual({
      ok: false,
      error: { field: 'classId', code: 'required' },
    });
    expect(await copy(colleague, resource.id, cls.id)).toEqual({
      ok: false,
      error: { field: 'classId', code: 'not_allowed' },
    });
    const made = valueOf(await copy(author, resource.id, cls.id));
    expect(await world.projects.findById(author.schoolId, made.id as ProjectId)).toMatchObject({
      classId: cls.id,
      ownerId: author.id,
      status: 'draft',
      assignmentId: null,
    });
  });

  it('copies nothing the teacher may not open', async () => {
    const { other, plan, shared, copy } = await library();
    const resource = await shared('plan', plan.id);
    expect(await copy(other, resource.id)).toEqual(notFound);
  });
});

describe('stopping a share', () => {
  it('is for the author only, and leaves copies with their makers', async () => {
    const { world, author, colleague, plan, shared, copy, browse } = await library();
    const resource = await shared('plan', plan.id);
    const made = valueOf(await copy(colleague, resource.id));
    const stop = (actor: User) => new StopSharing(world).execute({ actor, id: resource.id });
    expect(await stop(colleague)).toEqual(notFound);
    expect(valueOf(await stop(author))).toBe(true);
    expect((await browse(colleague)).results).toEqual([]);
    expect(
      await world.lessonPlans.findById(colleague.schoolId, made.id as LessonPlanId),
    ).not.toBeNull();
    expect(actions(world)).toContain('resource_unshared');
  });
});

describe('reports and the super admin', () => {
  async function reported() {
    const lib = await library();
    const resource = await lib.shared('plan', lib.plan.id, { audience: 'network' });
    valueOf(await lib.moderate('approve', resource.id));
    const report = (actor: User, reason = 'student_info', note: string | null = null) =>
      new ReportSharedResource(lib.world).execute({ actor, id: resource.id, reason, note });
    return { ...lib, resource, report };
  }

  it('takes one report per teacher, never from the author', async () => {
    const { world, author, other, admin, resource, report, open } = await reported();
    expect(valueOf(await report(other))).toBe(true);
    expect(valueOf(await report(other))).toBe(true);
    expect(await report(author)).toEqual({
      ok: false,
      error: { field: 'resource', code: 'not_allowed' },
    });
    expect(valueOf(await open(other, resource.id))).toMatchObject({
      canReport: false,
      reported: true,
    });
    const page = valueOf(await new GetAdminLibrary(world).execute({ actor: admin }));
    expect(page.reports).toHaveLength(1);
    expect(page.reports[0]?.share?.resource.id).toBe(resource.id);
    expect(page.reports[0]?.share?.schoolName).not.toBe('');
  });

  it('cannot report a share the teacher cannot see', async () => {
    const { other, plan, shared, world } = await library();
    const resource = await shared('plan', plan.id);
    expect(
      await new ReportSharedResource(world).execute({
        actor: other,
        id: resource.id,
        reason: 'student_info',
        note: null,
      }),
    ).toEqual(notFound);
  });

  it('hides a reported share and clears its reports, and can show it again', async () => {
    const { world, admin, other, author, resource, report, moderate, browse } = await reported();
    valueOf(await report(other));
    expect(valueOf(await moderate('hide', resource.id, 'Shows a student'))).toMatchObject({
      status: 'hidden',
      reviewNote: 'Shows a student',
    });
    expect((await browse(other)).results).toEqual([]);
    expect((await browse(author)).mine[0]?.status).toBe('hidden');
    expect(valueOf(await new GetAdminLibrary(world).execute({ actor: admin })).reports).toEqual([]);
    valueOf(await moderate('restore', resource.id));
    expect((await browse(other)).results).toHaveLength(1);
    const logged = world.auditLog.events.filter((e) => e.action === 'resource_hidden');
    expect(logged[0]).toMatchObject({ schoolId: author.schoolId, actorId: admin.id });
  });

  it('dismisses reports and leaves the share as it was', async () => {
    const { world, admin, other, resource, report, moderate } = await reported();
    valueOf(await report(other));
    expect(valueOf(await moderate('dismiss', resource.id)).status).toBe('shared');
    expect(valueOf(await new GetAdminLibrary(world).execute({ actor: admin })).reports).toEqual([]);
  });

  it("lists every school's shares for the super admin only", async () => {
    const { world, admin, author, colleague, plan, rubric, shared, moderate } = await library();
    const pending = await shared('plan', plan.id, { audience: 'network' });
    await shared('rubric', rubric.id);
    const page = valueOf(await new GetAdminLibrary(world).execute({ actor: admin }));
    expect(page.pending.map((s) => s.resource.id)).toEqual([pending.id]);
    expect(page.all).toHaveLength(2);
    expect(page.all[0]?.resource.authorName).toBe('Ana López');
    expect(new GetAdminLibrary(world).isOpenTo(admin)).toBe(true);
    for (const actor of [author, colleague]) {
      expect(new GetAdminLibrary(world).isOpenTo(actor)).toBe(false);
      expect(await new GetAdminLibrary(world).execute({ actor })).toEqual(forbidden);
      expect(await moderate('approve', pending.id, null, actor)).toEqual(forbidden);
    }
    expect(await moderate('approve', 'none' as SharedResourceId)).toEqual(notFound);
  });
});

describe('school scoping', () => {
  it("never reaches another school's work through sharing", async () => {
    const { world, other, otherClass, plan, project, rubric } = await library();
    const share = (kind: 'plan' | 'project' | 'rubric', sourceId: string) =>
      new ShareResource(world).execute({
        actor: other,
        kind,
        sourceId,
        details: details(),
      });
    expect(await share('plan', plan.id)).toEqual(notFound);
    expect(await share('project', project.id)).toEqual(notFound);
    expect(await share('rubric', rubric.id)).toEqual(notFound);
    expect(
      await new StopSharing(world).execute({ actor: other, id: 'share-x' as SharedResourceId }),
    ).toEqual(notFound);
    expect(otherClass.schoolId).not.toBe(plan.schoolId);
    expect(await world.lessonPlans.findById(other.schoolId, 'plan-1' as LessonPlanId)).toBeNull();
  });
});
