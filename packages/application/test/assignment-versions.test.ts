import { describe, expect, it } from 'vitest';
import type { AdaptedText, QuestionId, StudentId } from '@thp/domain';
import { FakeAssignmentAdapter } from '@thp/testing';
import {
  AdaptationHandler,
  ApproveAdaptation,
  DeleteAssignmentVersion,
  GetAdaptationDraft,
  GetStudentAssignment,
  IssueLinks,
  ListApprovals,
  ListAssignmentVersions,
  RequestAdaptation,
  SaveInstructions,
  SaveQuestions,
  SetStudentSupports,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const q1 = 'q1' as QuestionId;
const q2 = 'q2' as QuestionId;
const q3 = 'q3' as QuestionId;

/** A planets quiz: a multiple-choice, a matching and a short-answer question. */
async function quiz(world: World, email?: string) {
  const setup = await gradedClass(world, email);
  const assignment = await setup.assign('Planets', 'Pruebas cortas', 9);
  const base = { actor: setup.actor, classId: setup.cls.id, assignmentId: assignment.id };
  valueOf(
    await new SaveInstructions(world).execute({ ...base, instructions: 'Answer every question.' }),
  );
  valueOf(
    await new SaveQuestions(world).execute({
      ...base,
      questions: [
        {
          id: q1,
          type: 'multiple_choice',
          prompt: 'Which planet is closest to the Sun?',
          options: ['Mercury', 'Venus', 'Mars'],
          correctOption: 0,
        },
        {
          id: q2,
          type: 'matching',
          prompt: 'Match each planet to its colour.',
          pairs: [
            { left: 'Mars', right: 'Red' },
            { left: 'Neptune', right: 'Blue' },
          ],
        },
        {
          id: q3,
          type: 'short_answer',
          prompt: 'Why do we have day and night?',
          modelAnswer: 'Because the Earth turns.',
        },
      ],
    }),
  );
  const supports = async (studentId: StudentId, list: string[]) =>
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        studentId,
        supports: list,
        interests: [],
      }),
    );
  return { ...setup, assignment, base, supports };
}

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext(['assignment.adapt']);
  if (claimed === null) throw new Error('no job');
  const result = await new AdaptationHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  else await world.jobs.fail(claimed.id, result.error.code);
  return result;
}

async function drafted(world: World, areas = ['reading', 'attention']) {
  const s = await quiz(world);
  await s.supports(s.ana.id, ['easy_font']);
  await s.supports(s.ben.id, ['small_group']);
  const job = valueOf(await new RequestAdaptation(world).execute({ ...s.base, areas }));
  valueOf(await runJob(world));
  const draft = valueOf(
    await new GetAdaptationDraft(world).execute({ actor: s.actor, jobId: job.id }),
  );
  return { ...s, job, draft };
}

describe('Adapt an assignment for chosen students', () => {
  it('sends the AI the wording and areas only: no answers, students or class', async () => {
    const world = makeWorld();
    const s = await drafted(world);

    expect(s.job.kind).toBe('assignment.adapt');
    const [sent] = world.assignmentAdapter.requests;
    expect(sent).toEqual({
      title: 'Planets',
      areas: ['reading', 'attention'],
      language: s.actor.language,
      text: {
        instructions: 'Answer every question.',
        questions: [
          {
            id: q1,
            type: 'multiple_choice',
            prompt: 'Which planet is closest to the Sun?',
            instructions: null,
            options: ['Mercury', 'Venus', 'Mars'],
          },
          {
            id: q3,
            type: 'short_answer',
            prompt: 'Why do we have day and night?',
            instructions: null,
            options: [],
          },
        ],
      },
    });
    for (const hidden of ['Earth turns', 'Ana', 'Zayas', 'Ciencias', 'correctOption', 'Neptune']) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }
  });

  it('shows the draft beside the original, suggesting students whose supports match', async () => {
    const world = makeWorld();
    const s = await drafted(world);

    expect(s.draft).toMatchObject({
      classId: s.cls.id,
      areas: ['reading', 'attention'],
      current: true,
      suggested: [s.ana.id],
    });
    expect(s.draft.assignment.id).toBe(s.assignment.id);
    expect(s.draft.text.questions.map((q) => q.prompt)).toEqual([
      'Which planet is closest to the Sun? (adapted)',
      'Why do we have day and night? (adapted)',
    ]);
    expect(s.draft.students.map((student) => student.id)).toEqual([s.ana.id, s.ben.id, s.cara.id]);
  });

  it('refuses unknown areas, and an assignment with nothing to adapt', async () => {
    const world = makeWorld();
    const s = await quiz(world);
    expect(await new RequestAdaptation(world).execute({ ...s.base, areas: ['dyslexia'] })).toEqual({
      ok: false,
      error: { field: 'areas', code: 'not_allowed' },
    });
    expect(await new RequestAdaptation(world).execute({ ...s.base, areas: [] })).toEqual({
      ok: false,
      error: { field: 'areas', code: 'required' },
    });
    const empty = await s.assign('Empty', 'Pruebas cortas', 10);
    expect(
      await new RequestAdaptation(world).execute({
        ...s.base,
        assignmentId: empty.id,
        areas: ['reading'],
      }),
    ).toEqual({ ok: false, error: { code: 'no_questions' } });
  });

  it('saves the teacher’s edited version for the students they chose, and logs the approval', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const edited: AdaptedText = {
      ...s.draft.text,
      instructions: '1. [ ] Read each question.\n2. [ ] Answer it.',
    };

    const version = valueOf(
      await new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: edited,
        studentIds: [s.ana.id, s.cara.id],
      }),
    );

    expect(version).toMatchObject({
      assignmentId: s.assignment.id,
      areas: ['reading', 'attention'],
      text: edited,
      studentIds: [s.ana.id, s.cara.id],
      approvedBy: s.actor.id,
    });
    const listed = valueOf(await new ListAssignmentVersions(world).execute(s.base));
    expect(listed).toEqual([{ version, current: true }]);
    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]?.event).toMatchObject({
      action: 'ai_assignment_version_approved',
      targetId: s.assignment.id,
      classId: s.cls.id,
      count: 2,
    });
    expect(approvals.rows[0]?.item).toEqual({ kind: 'title', text: 'Planets' });
  });

  it('refuses a version that changes the questions, names a condition or has no students', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const approve = (text: AdaptedText, studentIds: StudentId[] = [s.ana.id]) =>
      new ApproveAdaptation(world).execute({ actor: s.actor, jobId: s.job.id, text, studentIds });

    expect(await approve({ ...s.draft.text, questions: s.draft.text.questions.slice(1) })).toEqual({
      ok: false,
      error: { code: 'adaptation_invalid' },
    });
    expect(await approve({ ...s.draft.text, instructions: 'For students with dyslexia.' })).toEqual(
      { ok: false, error: { code: 'adaptation_invalid' } },
    );
    expect(await approve(s.draft.text, [])).toEqual({ ok: false, error: { code: 'empty_group' } });
    expect(await approve(s.draft.text, ['someone-else' as StudentId])).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('refuses to approve a draft once the teacher has changed the original', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await new SaveInstructions(world).execute({ ...s.base, instructions: 'New rules.' }));

    expect(
      await new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: s.draft.text,
        studentIds: [s.ana.id],
      }),
    ).toEqual({ ok: false, error: { code: 'assignment_changed' } });
  });

  it('gives each student one version at most: a new version moves them', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const approve = (studentIds: StudentId[]) =>
      new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: s.draft.text,
        studentIds,
      });
    const first = valueOf(await approve([s.ana.id, s.ben.id]));
    const second = valueOf(await approve([s.ben.id]));

    const listed = valueOf(await new ListAssignmentVersions(world).execute(s.base));
    expect(listed.map((row) => [row.version.id, row.version.studentIds])).toEqual([
      [first.id, [s.ana.id]],
      [second.id, [s.ben.id]],
    ]);
  });

  it('shows each chosen student their version, unlabelled, and everyone else the original', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(
      await new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: s.draft.text,
        studentIds: [s.ana.id],
      }),
    );
    const issued = valueOf(
      await new IssueLinks(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    const open = (studentId: StudentId) =>
      new GetStudentAssignment(world).execute({
        token: issued.find((row) => row.student.id === studentId)?.token ?? '',
        assignmentId: s.assignment.id,
      });

    const ana = valueOf(await open(s.ana.id));
    expect(ana.questions.map((q) => q.prompt)).toEqual([
      'Which planet is closest to the Sun? (adapted)',
      'Match each planet to its colour.',
      'Why do we have day and night? (adapted)',
    ]);
    expect(ana.assignment.title).toBe('Planets');
    expect(JSON.stringify(ana)).not.toMatch(/adapt(ed)? version|reading|attention/u);
    const ben = valueOf(await open(s.ben.id));
    expect(ben.questions[0]?.prompt).toBe('Which planet is closest to the Sun?');
  });

  it('pauses a version when the original changes, until the teacher drafts it again', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(
      await new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: s.draft.text,
        studentIds: [s.ana.id],
      }),
    );
    valueOf(await new SaveInstructions(world).execute({ ...s.base, instructions: 'New rules.' }));

    const listed = valueOf(await new ListAssignmentVersions(world).execute(s.base));
    expect(listed[0]?.current).toBe(false);
  });

  it('lets the teacher delete a version', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const version = valueOf(
      await new ApproveAdaptation(world).execute({
        actor: s.actor,
        jobId: s.job.id,
        text: s.draft.text,
        studentIds: [s.ana.id],
      }),
    );
    valueOf(await new DeleteAssignmentVersion(world).execute({ ...s.base, versionId: version.id }));
    expect(valueOf(await new ListAssignmentVersions(world).execute(s.base))).toEqual([]);
  });

  it('keeps every step inside the school: another school finds nothing', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const outsider = (await gradedClass(world, 'other@school.test')).actor;

    expect(
      await new GetAdaptationDraft(world).execute({ actor: outsider, jobId: s.job.id }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(
      await new RequestAdaptation(world).execute({ ...s.base, actor: outsider, areas: ['math'] }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(await new ListAssignmentVersions(world).execute({ ...s.base, actor: outsider })).toEqual(
      { ok: false, error: { code: 'not_found' } },
    );
    const colleague = colleagueOf(s.actor);
    expect(
      await new GetAdaptationDraft(world).execute({ actor: colleague, jobId: s.job.id }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });

  it('fails the job, saving nothing, when the AI’s draft does not keep the questions', async () => {
    const world = makeWorld();
    const s = await quiz(world);
    world.assignmentAdapter = new FakeAssignmentAdapter('invalid_output');
    valueOf(await new RequestAdaptation(world).execute({ ...s.base, areas: ['math'] }));
    expect(await runJob(world)).toEqual({ ok: false, error: { code: 'invalid_output' } });
  });
});
