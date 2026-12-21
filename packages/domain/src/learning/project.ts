import { createAssignment, type Assignment } from '../gradebook/assignment.ts';
import type { Question } from '../gradebook/question.ts';
import type {
  AssignmentId,
  ClassId,
  GradeCategoryId,
  ProjectId,
  QuestionId,
  SchoolId,
  UserId,
} from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { parseMaterialSupports, type MaterialSupportArea } from '../students/material-supports.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  optionalText,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';

/** How long each part of a project may be, and how many of each it holds. */
export const projectLimits = {
  standards: { min: 1, max: 3 },
  angle: 300,
  days: { min: 3, max: 10 },
  title: 120,
  scenario: 1200,
  step: 200,
  stepsPerDay: { min: 1, max: 4 },
  material: 120,
  materials: 12,
  deliverable: 400,
  deliverables: { min: 1, max: 3 },
  criterionName: 60,
  descriptor: 80,
  criteria: { min: 2, max: 4 },
  /** Rubric levels, highest first: 4, 3, 2, 1. */
  levels: 4,
  points: { max: 1000 },
} as const;

/** A row of the project's rubric: what is assessed, and one descriptor per level. */
export interface ProjectCriterion {
  readonly name: string;
  /** Highest level first. */
  readonly descriptors: readonly string[];
}

/** What the AI drafts and the teacher edits. */
export interface ProjectContent {
  readonly title: string;
  /** The real-world problem the students take on. */
  readonly scenario: string;
  /** The steps of each day, in order. */
  readonly days: readonly (readonly string[])[];
  readonly materials: readonly string[];
  /** What each student hands in: each becomes an open question of the assignment. */
  readonly deliverables: readonly string[];
  readonly criteria: readonly ProjectCriterion[];
}

export type ProjectStatus = 'draft' | 'assigned';

/**
 * TeacherHubPro 2.0: a real-world project on a class's standards. The AI drafts it and the
 * teacher edits it; students see it only once the teacher assigns it, as an assignment graded
 * the usual way. It describes the work, never a student.
 */
export interface Project extends ProjectContent {
  readonly id: ProjectId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  /** The teacher who asked for it. */
  readonly ownerId: UserId;
  readonly standards: readonly string[];
  /** The teacher's real-world angle, such as "our town after the storm". */
  readonly angle: string | null;
  readonly language: Language;
  readonly status: ProjectStatus;
  /** The assignment it became; null while it is a draft. */
  readonly assignmentId: AssignmentId | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export type ProjectFacts = Pick<
  Project,
  'id' | 'schoolId' | 'classId' | 'ownerId' | 'standards' | 'angle' | 'language'
>;

export interface ProjectRequest {
  readonly standards: readonly string[];
  readonly angle: string | null;
  readonly days: number;
  /** Learning-support areas built in for the whole class (needs, never conditions). */
  readonly supports: readonly MaterialSupportArea[];
}

/** What the teacher asks for: the standards, an optional angle and how many days. */
export function checkProjectRequest(input: {
  readonly standards: readonly string[];
  readonly angle: string | null;
  readonly days: number;
  readonly supports?: readonly string[];
}): Result<ProjectRequest, ValidationError> {
  const standards = [...new Set(input.standards.map((code) => code.trim()).filter(Boolean))];
  if (standards.length < projectLimits.standards.min) return invalid('standards', 'required');
  if (standards.length > projectLimits.standards.max) return invalid('standards', 'too_long');
  if (standards.some((code) => code.length > 60)) return invalid('standards', 'too_long');
  const angle = optionalText('angle', input.angle, projectLimits.angle);
  if (!angle.ok) return angle;
  if (!isWholeNumberIn(input.days, projectLimits.days))
    return outOfRange('days', projectLimits.days);
  const supports = parseMaterialSupports('supports', input.supports);
  if (!supports.ok) return supports;
  return ok({ standards, angle: angle.value, days: input.days, supports: supports.value });
}

/** The filled entries of a list, each checked for length. */
function filledList(
  field: string,
  values: readonly string[],
  maxLength: number,
): Result<string[], ValidationError> {
  const filled = values.map((value) => value.trim()).filter((value) => value !== '');
  if (filled.some((value) => value.length > maxLength)) return invalid(field, 'too_long');
  return ok(filled);
}

function checkDays(days: readonly (readonly string[])[]): Result<string[][], ValidationError> {
  if (days.length < projectLimits.days.min) return invalid('days', 'too_short');
  if (days.length > projectLimits.days.max) return invalid('days', 'too_long');
  const checked: string[][] = [];
  for (const day of days) {
    const steps = filledList('days', day, projectLimits.step);
    if (!steps.ok) return steps;
    if (steps.value.length < projectLimits.stepsPerDay.min) return invalid('days', 'required');
    if (steps.value.length > projectLimits.stepsPerDay.max) return invalid('days', 'too_long');
    checked.push(steps.value);
  }
  return ok(checked);
}

function checkCriteria(
  criteria: readonly ProjectCriterion[],
): Result<ProjectCriterion[], ValidationError> {
  const kept = criteria.filter(
    (row) => row.name.trim() !== '' || row.descriptors.some((d) => d.trim() !== ''),
  );
  if (kept.length < projectLimits.criteria.min) return invalid('criteria', 'too_short');
  if (kept.length > projectLimits.criteria.max) return invalid('criteria', 'too_long');
  const checked: ProjectCriterion[] = [];
  for (const row of kept) {
    const name = requiredText('criteria', row.name, projectLimits.criterionName);
    if (!name.ok) return name;
    const descriptors = row.descriptors.map((d) => d.trim());
    if (descriptors.length !== projectLimits.levels || descriptors.some((d) => d === '')) {
      return invalid('criteria', 'invalid_format');
    }
    if (descriptors.some((d) => d.length > projectLimits.descriptor)) {
      return invalid('criteria', 'too_long');
    }
    checked.push({ name: name.value, descriptors });
  }
  return ok(checked);
}

/** Checks a project's words, as the AI or the teacher sent them; blank entries are dropped. */
export function checkProjectContent(
  edits: ProjectContent,
): Result<ProjectContent, ValidationError> {
  const title = requiredText('title', edits.title, projectLimits.title);
  if (!title.ok) return title;
  const scenario = requiredText('scenario', edits.scenario, projectLimits.scenario);
  if (!scenario.ok) return scenario;
  const days = checkDays(edits.days);
  if (!days.ok) return days;
  const materials = filledList('materials', edits.materials, projectLimits.material);
  if (!materials.ok) return materials;
  if (materials.value.length > projectLimits.materials) return invalid('materials', 'too_long');
  const deliverables = filledList('deliverables', edits.deliverables, projectLimits.deliverable);
  if (!deliverables.ok) return deliverables;
  if (deliverables.value.length < projectLimits.deliverables.min) {
    return invalid('deliverables', 'required');
  }
  if (deliverables.value.length > projectLimits.deliverables.max) {
    return invalid('deliverables', 'too_long');
  }
  const criteria = checkCriteria(edits.criteria);
  if (!criteria.ok) return criteria;
  return ok({
    title: title.value,
    scenario: scenario.value,
    days: days.value,
    materials: materials.value,
    deliverables: deliverables.value,
    criteria: criteria.value,
  });
}

const contentOf = (content: ProjectContent): ProjectContent => ({
  title: content.title,
  scenario: content.scenario,
  days: content.days,
  materials: content.materials,
  deliverables: content.deliverables,
  criteria: content.criteria,
});

/** A new project from the AI's checked draft: a draft until the teacher assigns it. */
export const newProject = (facts: ProjectFacts, content: ProjectContent, now: Date): Project => ({
  ...facts,
  ...contentOf(content),
  status: 'draft',
  assignmentId: null,
  createdAt: now,
  updatedAt: now,
});

/** The teacher's changes to a draft; an assigned project is changed through its assignment. */
export function editProject(
  project: Project,
  edits: ProjectContent,
  now: Date,
): Result<Project, ValidationError> {
  if (project.status !== 'draft') return invalid('status', 'not_allowed');
  const content = checkProjectContent(edits);
  if (!content.ok) return content;
  return ok({ ...project, ...content.value, updatedAt: now });
}

export const assignProject = (
  project: Project,
  assignmentId: AssignmentId,
  now: Date,
): Project => ({ ...project, status: 'assigned', assignmentId, updatedAt: now });

/** The rubric as a grading guide: each criterion, then its levels from 4 down to 1. */
export const projectRubricText = (criteria: readonly ProjectCriterion[]): string =>
  criteria
    .map((row) =>
      [
        row.name,
        ...row.descriptors.map(
          (descriptor, index) => `${String(projectLimits.levels - index)}: ${descriptor}`,
        ),
      ].join('\n'),
    )
    .join('\n\n');

/** Splits the points over the parts as evenly as whole points allow, the first parts first. */
const splitPoints = (points: number, parts: number): number[] =>
  Array.from(
    { length: parts },
    (_, index) => Math.floor(points / parts) + (index < points % parts ? 1 : 0),
  );

/**
 * The assignment a project becomes: its scenario as the instructions, and each part to hand in
 * as an open question graded with the project's rubric and testing its standards.
 */
export function projectAssignment(
  project: Project,
  facts: {
    readonly id: AssignmentId;
    readonly categoryId: GradeCategoryId;
    readonly points: number;
    readonly dueDate: string | null;
    readonly questionIds: readonly QuestionId[];
  },
): Result<Assignment, ValidationError> {
  const parts = project.deliverables.length;
  const range = { min: parts, max: projectLimits.points.max };
  if (!isWholeNumberIn(facts.points, range)) return outOfRange('points', range);
  const rubric = projectRubricText(project.criteria);
  const points = splitPoints(facts.points, parts);
  const questions: Question[] = project.deliverables.map((prompt, index) => ({
    id: facts.questionIds[index] ?? (`${facts.id}-${String(index + 1)}` as QuestionId),
    type: 'essay',
    prompt,
    points: points[index] ?? 1,
    instructions: null,
    standards: project.standards,
    rubric,
  }));
  return createAssignment({
    id: facts.id,
    schoolId: project.schoolId,
    classId: project.classId,
    categoryId: facts.categoryId,
    title: project.title,
    points: facts.points,
    dueDate: facts.dueDate,
    instructions: project.scenario,
    questions,
    standards: project.standards,
  });
}
