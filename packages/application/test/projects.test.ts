import { describe, expect, it } from 'vitest';
import { projectRubricText, type ProjectId } from '@thp/domain';
import { FakeProjectWriter, someProjectContent } from '@thp/testing';
import {
  AssignProject,
  DeleteProject,
  GetProject,
  GetStudentProject,
  IssueLinks,
  JobHandlerRegistry,
  ListApprovals,
  ListClassProjects,
  ProjectHandler,
  RequestProject,
  RunNextJob,
  SubmitAnswers,
  UpdateProject,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };
const nf = 'CCSS.Math.Content.3.NF.A.1';

async function runJobs(world: World, writer = world.projectWriter) {
  const run = new RunNextJob({
    jobs: world.jobs,
    handlers: new JobHandlerRegistry([new ProjectHandler({ ...world, projectWriter: writer })]),
  });
  while ((await run.execute()) !== 'idle');
}

const request = { standards: [nf], angle: 'our town after the storm', days: 3 };

/** A teacher's class with a drafted project on nf. */
async function drafted(world: World, email?: string) {
  const s = await gradedClass(world, email);
  valueOf(
    await new RequestProject(world).execute({ actor: s.actor, classId: s.cls.id, ...request }),
  );
  await runJobs(world);
  const [project] = valueOf(
    await new ListClassProjects(world).execute({ actor: s.actor, classId: s.cls.id }),
  ).projects;
  if (project === undefined) throw new Error('no project');
  return { ...s, project, ref: { actor: s.actor, projectId: project.id } };
}

const assign = (world: World, s: Awaited<ReturnType<typeof drafted>>, extra = {}) =>
  new AssignProject(world).execute({
    ...s.ref,
    categoryId: s.category('Proyectos'),
    points: 20,
    dueDate: '2026-12-30',
    saveRubric: null,
    ...extra,
  });

describe('Real-world projects: the AI drafts a project for the teacher', () => {
  it('sends the class’s subject, grade, standards, angle, days and language, nothing else', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    expect(world.projectWriter.requests).toEqual([
      {
        subject: s.cls.subject,
        grade: s.cls.grade,
        standards: [{ code: nf, description: expect.any(String) as string }],
        angle: 'our town after the storm',
        days: 3,
        language: s.actor.language,
        supports: [],
      },
    ]);
    expect(JSON.stringify(world.projectWriter.requests)).not.toContain('Ana');
    expect(s.project).toMatchObject({
      status: 'draft',
      standards: [nf],
      ownerId: s.actor.id,
      days: [['Day 1 step'], ['Day 2 step'], ['Day 3 step']],
    });
  });

  it('passes on the learning-support areas the teacher chose', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    valueOf(
      await new RequestProject(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        ...request,
        supports: ['writing'],
      }),
    );
    await runJobs(world);
    expect(world.projectWriter.requests[0]).toMatchObject({ supports: ['writing'] });
  });

  it('checks the request and the AI access before queueing anything', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    const base = { actor: s.actor, classId: s.cls.id };
    expect(
      await new RequestProject(world).execute({ ...base, ...request, standards: [] }),
    ).toMatchObject({ ok: false, error: { field: 'standards' } });
    expect(
      await new RequestProject(world).execute({ ...base, ...request, days: 20 }),
    ).toMatchObject({ ok: false, error: { field: 'days' } });
    await runJobs(world);
    expect(world.projectWriter.requests).toEqual([]);
  });

  it('keeps nothing when the AI fails', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    valueOf(
      await new RequestProject(world).execute({ actor: s.actor, classId: s.cls.id, ...request }),
    );
    await runJobs(world, new FakeProjectWriter('ai_unavailable'));
    expect(
      valueOf(await new ListClassProjects(world).execute({ actor: s.actor, classId: s.cls.id }))
        .projects,
    ).toEqual([]);
  });
});

describe('Real-world projects: the class’s standards to choose from', () => {
  it('suggests the standards of the class’s assignments and lesson plans, once each', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    const quiz = await s.assign('Quiz', 'Pruebas cortas', 10);
    await world.assignments.save({ ...quiz, standards: [nf, '4.NF.A.2'] });
    const listed = valueOf(
      await new ListClassProjects(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    expect(listed.suggestions.map((standard) => standard.code)).toEqual([nf, '4.NF.A.2']);
  });
});

describe('Real-world projects: the teacher edits and assigns', () => {
  it('saves the teacher’s edits to a draft', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const edited = valueOf(
      await new UpdateProject(world).execute({
        ...s.ref,
        content: someProjectContent({ title: 'Shelves for the store' }),
      }),
    );
    expect(edited.title).toBe('Shelves for the store');
    expect(
      await new UpdateProject(world).execute({
        ...s.ref,
        content: someProjectContent({ deliverables: [] }),
      }),
    ).toMatchObject({ ok: false, error: { field: 'deliverables', code: 'required' } });
    const view = valueOf(await new GetProject(world).execute(s.ref));
    expect(view.project.title).toBe('Shelves for the store');
    expect(view.categories.map((c) => c.name)).toContain('Proyectos');
  });

  it('becomes an assignment graded with its rubric, logged as an approval', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const { project, assignment } = valueOf(await assign(world, s));
    expect(project).toMatchObject({ status: 'assigned', assignmentId: assignment.id });
    expect(assignment).toMatchObject({
      classId: s.cls.id,
      categoryId: s.category('Proyectos'),
      title: s.project.title,
      instructions: s.project.scenario,
      standards: [nf],
      dueDate: '2026-12-30',
    });
    expect(assignment.questions).toHaveLength(2);
    expect(assignment.questions[0]).toMatchObject({
      type: 'essay',
      points: 10,
      rubric: projectRubricText(s.project.criteria),
    });
    expect(await world.assignments.findById(s.actor.schoolId, assignment.id)).toEqual(assignment);

    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]).toMatchObject({
      event: { action: 'ai_project_assigned' },
      item: { kind: 'title', text: s.project.title },
    });

    // Assigned once; it is no longer a draft to edit or delete.
    expect(await assign(world, s)).toMatchObject({ ok: false, error: { field: 'status' } });
    expect(
      await new UpdateProject(world).execute({ ...s.ref, content: someProjectContent() }),
    ).toMatchObject({ ok: false, error: { field: 'status' } });
    expect(await new DeleteProject(world).execute(s.ref)).toMatchObject({
      ok: false,
      error: { field: 'status' },
    });
  });

  it('saves the rubric to the teacher’s rubrics when asked', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(
      await assign(world, s, {
        saveRubric: { levels: ['Excelente', 'Competente', 'En desarrollo', 'Inicial'] },
      }),
    );
    const [rubric] = await world.rubrics.listByTeacher(s.actor.schoolId, s.actor.id);
    expect(rubric).toMatchObject({
      title: s.project.title,
      levels: [
        { label: 'Excelente', points: 4 },
        { label: 'Competente', points: 3 },
        { label: 'En desarrollo', points: 2 },
        { label: 'Inicial', points: 1 },
      ],
      criteria: s.project.criteria,
    });
  });

  it('refuses a category of another class, and points below one per part', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const other = await gradedClass(world, 'other@x.edu');
    expect(await assign(world, s, { categoryId: other.category('Proyectos') })).toEqual(notFound);
    expect(await assign(world, s, { points: 1 })).toMatchObject({
      ok: false,
      error: { field: 'points' },
    });
  });

  it('deletes a draft', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    expect(await new DeleteProject(world).execute(s.ref)).toEqual({ ok: true, value: undefined });
    expect(await new GetProject(world).execute(s.ref)).toEqual(notFound);
  });
});

describe('Real-world projects: students', () => {
  it('see the assigned project on their link and hand in their parts', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const { assignment } = valueOf(await assign(world, s));
    const issued = valueOf(
      await new IssueLinks(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    const token = issued.find((row) => row.student.firstName === 'Ana')?.token ?? '';

    const view = valueOf(
      await new GetStudentProject(world).execute({ token, assignmentId: assignment.id }),
    );
    expect(view).toEqual({
      title: s.project.title,
      scenario: s.project.scenario,
      days: s.project.days,
      materials: s.project.materials,
      criteria: s.project.criteria,
      standards: [nf],
      language: s.project.language,
    });
    const [first, second] = assignment.questions;
    valueOf(
      await new SubmitAnswers(world).execute({
        token,
        assignmentId: assignment.id,
        answers: { [first?.id ?? '']: 'My plan', [second?.id ?? '']: 'Because' },
      }),
    );
    expect(
      await new GetStudentProject(world).execute({ token: 'nope', assignmentId: assignment.id }),
    ).toEqual(notFound);
  });

  it('show nothing for an ordinary assignment', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    const plain = await s.assign('Quiz', 'Pruebas cortas', 10);
    const issued = valueOf(
      await new IssueLinks(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    const token = issued[0]?.token ?? '';
    expect(await new GetStudentProject(world).execute({ token, assignmentId: plain.id })).toEqual(
      notFound,
    );
  });
});

describe('Real-world projects: who may see them', () => {
  it('keeps a project from a colleague and from another school', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const colleague = colleagueOf(s.actor);
    await world.users.save(colleague);
    expect(await new GetProject(world).execute({ ...s.ref, actor: colleague })).toEqual(forbidden);
    expect(
      await new ListClassProjects(world).execute({ actor: colleague, classId: s.cls.id }),
    ).toEqual(forbidden);

    const other = await gradedClass(world, 'other@x.edu');
    expect(await new GetProject(world).execute({ ...s.ref, actor: other.actor })).toEqual(notFound);
    expect(
      await new RequestProject(world).execute({
        actor: other.actor,
        classId: s.cls.id,
        ...request,
      }),
    ).toEqual(notFound);
    expect(await new DeleteProject(world).execute({ ...s.ref, actor: other.actor })).toEqual(
      notFound,
    );
    expect(
      await new GetProject(world).execute({ ...s.ref, projectId: 'missing' as ProjectId }),
    ).toEqual(notFound);
  });
});
