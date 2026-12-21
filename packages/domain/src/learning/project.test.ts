import { describe, expect, it } from 'vitest';
import type {
  AssignmentId,
  ClassId,
  GradeCategoryId,
  ProjectId,
  QuestionId,
  SchoolId,
  UserId,
} from '../shared/ids.ts';
import {
  assignProject,
  checkProjectContent,
  checkProjectRequest,
  editProject,
  newProject,
  projectAssignment,
  projectLimits,
  projectRubricText,
  type ProjectContent,
} from './project.ts';

const now = new Date('2026-12-18T15:00:00Z');
const later = new Date('2026-12-19T15:00:00Z');

const content: ProjectContent = {
  title: 'Rebuild the corner store',
  scenario: 'After the storm, the corner store needs new shelves. Plan them with fractions.',
  days: [['Measure the shelves'], ['Split each shelf into equal parts'], ['Present the plan']],
  materials: ['Ruler', 'Grid paper'],
  deliverables: ['Draw your shelf plan and explain each fraction.', 'What would you change?'],
  criteria: [
    { name: 'Fractions', descriptors: ['All exact', 'Mostly exact', 'Some errors', 'Many errors'] },
    { name: 'Explaining', descriptors: ['Clear', 'Mostly clear', 'Unclear', 'Missing'] },
  ],
};

const project = () =>
  newProject(
    {
      id: 'project-1' as ProjectId,
      schoolId: 'school-a' as SchoolId,
      classId: 'class-1' as ClassId,
      ownerId: 'teacher-1' as UserId,
      standards: ['3.NF.A.1'],
      angle: 'our town after the storm',
      language: 'en',
    },
    content,
    now,
  );

describe('a real-world project', () => {
  it('asks for one to three standards, a short angle and three to ten days', () => {
    expect(checkProjectRequest({ standards: [' 3.NF.A.1 ', ''], angle: '  ', days: 5 })).toEqual({
      ok: true,
      value: { standards: ['3.NF.A.1'], angle: null, days: 5, supports: [] },
    });
    expect(checkProjectRequest({ standards: [], angle: '', days: 5 })).toMatchObject({
      ok: false,
      error: { field: 'standards', code: 'required' },
    });
    expect(
      checkProjectRequest({ standards: ['A', 'B', 'C', 'D'], angle: '', days: 5 }),
    ).toMatchObject({ ok: false, error: { field: 'standards', code: 'too_long' } });
    expect(checkProjectRequest({ standards: ['A'], angle: '', days: 2 })).toMatchObject({
      ok: false,
      error: { field: 'days', code: 'out_of_range' },
    });
    expect(
      checkProjectRequest({ standards: ['A'], angle: 'x'.repeat(301), days: 4 }),
    ).toMatchObject({ ok: false, error: { field: 'angle', code: 'too_long' } });
    expect(
      checkProjectRequest({ standards: ['A'], angle: '', days: 4, supports: ['math', 'reading'] }),
    ).toMatchObject({ ok: true, value: { supports: ['reading', 'math'] } });
    expect(
      checkProjectRequest({ standards: ['A'], angle: '', days: 4, supports: ['adhd'] }),
    ).toMatchObject({ ok: false, error: { field: 'supports', code: 'not_allowed' } });
  });

  it('keeps filled steps, materials and parts, and refuses a rubric without four levels', () => {
    const checked = checkProjectContent({
      ...content,
      days: [['  Measure ', ''], ['Split'], ['Present']],
      materials: ['Ruler', ' '],
    });
    expect(checked).toMatchObject({
      ok: true,
      value: { days: [['Measure'], ['Split'], ['Present']], materials: ['Ruler'] },
    });
    expect(
      checkProjectContent({
        ...content,
        criteria: [
          { name: 'Fractions', descriptors: ['a', 'b', 'c'] },
          { name: 'Model', descriptors: ['a', 'b', 'c', 'd'] },
        ],
      }),
    ).toMatchObject({ ok: false, error: { field: 'criteria', code: 'invalid_format' } });
    expect(checkProjectContent({ ...content, days: [['A'], [''], ['C']] })).toMatchObject({
      ok: false,
      error: { field: 'days', code: 'required' },
    });
    expect(checkProjectContent({ ...content, deliverables: [] })).toMatchObject({
      ok: false,
      error: { field: 'deliverables', code: 'required' },
    });
    expect(
      checkProjectContent({ ...content, criteria: content.criteria.slice(0, 1) }),
    ).toMatchObject({ ok: false, error: { field: 'criteria', code: 'too_short' } });
  });

  it('starts as a draft the teacher can edit, and cannot be edited once assigned', () => {
    const draft = project();
    expect(draft).toMatchObject({ status: 'draft', assignmentId: null, createdAt: now });
    const edited = editProject(draft, { ...content, title: 'Shelves for the store' }, later);
    expect(edited).toMatchObject({ ok: true, value: { title: 'Shelves for the store' } });
    const assigned = assignProject(draft, 'assignment-1' as AssignmentId, later);
    expect(assigned).toMatchObject({ status: 'assigned', assignmentId: 'assignment-1' });
    expect(editProject(assigned, content, later)).toMatchObject({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
  });

  it('writes the rubric as a grading guide, highest level first', () => {
    expect(projectRubricText(content.criteria)).toBe(
      'Fractions\n4: All exact\n3: Mostly exact\n2: Some errors\n1: Many errors\n\n' +
        'Explaining\n4: Clear\n3: Mostly clear\n2: Unclear\n1: Missing',
    );
    const longest = Array.from({ length: projectLimits.criteria.max }, () => ({
      name: 'n'.repeat(projectLimits.criterionName),
      descriptors: Array.from({ length: 4 }, () => 'd'.repeat(projectLimits.descriptor)),
    }));
    expect(projectRubricText(longest).length).toBeLessThanOrEqual(2000);
  });

  it('becomes an assignment: the scenario as instructions, one open question per part', () => {
    const made = projectAssignment(project(), {
      id: 'assignment-1' as AssignmentId,
      categoryId: 'cat-project' as GradeCategoryId,
      points: 25,
      dueDate: '2026-12-30',
      questionIds: ['q-1', 'q-2'] as QuestionId[],
    });
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    expect(made.value).toMatchObject({
      title: 'Rebuild the corner store',
      instructions: content.scenario,
      categoryId: 'cat-project',
      dueDate: '2026-12-30',
      standards: ['3.NF.A.1'],
    });
    expect(made.value.questions).toEqual([
      expect.objectContaining({
        id: 'q-1',
        type: 'essay',
        prompt: content.deliverables[0],
        points: 13,
        rubric: projectRubricText(content.criteria),
        standards: ['3.NF.A.1'],
      }),
      expect.objectContaining({ id: 'q-2', type: 'essay', points: 12 }),
    ]);
  });

  it('needs whole points, at least one per part', () => {
    const facts = {
      id: 'assignment-1' as AssignmentId,
      categoryId: 'cat-project' as GradeCategoryId,
      dueDate: null,
      questionIds: ['q-1', 'q-2'] as QuestionId[],
    };
    expect(projectAssignment(project(), { ...facts, points: 1 })).toMatchObject({
      ok: false,
      error: { field: 'points', code: 'out_of_range' },
    });
    expect(projectAssignment(project(), { ...facts, points: 2.5 })).toMatchObject({
      ok: false,
      error: { field: 'points', code: 'out_of_range' },
    });
  });
});
