import { createGame, type Game } from '../games/game.ts';
import type { GameModeRegistry } from '../games/mode-registry.ts';
import { newProject, type Project } from '../learning/project.ts';
import { movePlanBody, type LessonPlan } from '../lesson-plans/lesson-plan.ts';
import { mondayOf } from '../lunch/lunch-menu.ts';
import { createRubric, type Rubric } from '../rubrics/rubric.ts';
import type {
  ClassId,
  GameId,
  LessonPlanId,
  ProjectId,
  RubricId,
  SchoolId,
  UserId,
} from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import type { Result } from '../shared/result.ts';
import type { ValidationError } from '../shared/validation.ts';
import type { SharedContentOf, SharedResource } from './shared-resource.ts';

/**
 * Copies of a share, made the copying teacher's own: in their school, with no class (a project
 * goes to the class they choose, as a draft), and nothing of the author's kept but the work.
 */
export interface CopyFacts<I> {
  readonly id: I;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  readonly now: Date;
}

/** A plan for the week of `today`, every date moved by the same amount. */
export const copyPlan = (
  resource: SharedResource,
  content: SharedContentOf<'plan'>,
  facts: CopyFacts<LessonPlanId> & { readonly today: LocalDate },
): LessonPlan => ({
  id: facts.id,
  schoolId: facts.schoolId,
  teacherId: facts.teacherId,
  title: content.title,
  classId: null,
  folderId: null,
  body: movePlanBody(content.body, mondayOf(facts.today)),
  language: resource.language,
});

export const copyGame = (
  resource: SharedResource,
  content: SharedContentOf<'game'>,
  facts: CopyFacts<GameId>,
  modes: GameModeRegistry,
): Result<Game, ValidationError> =>
  createGame(
    {
      id: facts.id,
      schoolId: facts.schoolId,
      teacherId: facts.teacherId,
      title: resource.title,
      mode: content.mode,
      content: content.content,
      language: resource.language,
      classId: null,
      createdAt: facts.now,
    },
    modes,
  );

export const copyRubric = (
  resource: SharedResource,
  content: SharedContentOf<'rubric'>,
  facts: CopyFacts<RubricId>,
): Result<Rubric, ValidationError> =>
  createRubric({
    id: facts.id,
    schoolId: facts.schoolId,
    teacherId: facts.teacherId,
    title: resource.title,
    subject: resource.subject,
    grade: resource.grade,
    levels: content.levels,
    criteria: content.criteria,
    language: resource.language,
    now: facts.now,
  });

/** A draft project for one of the teacher's classes. */
export const copyProject = (
  resource: SharedResource,
  content: SharedContentOf<'project'>,
  facts: CopyFacts<ProjectId> & { readonly classId: ClassId },
): Project =>
  newProject(
    {
      id: facts.id,
      schoolId: facts.schoolId,
      classId: facts.classId,
      ownerId: facts.teacherId,
      standards: content.standards,
      angle: content.angle,
      language: resource.language,
    },
    content.content,
    facts.now,
  );
