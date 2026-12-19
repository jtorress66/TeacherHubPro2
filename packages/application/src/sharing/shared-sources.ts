import {
  copyGame,
  copyPlan,
  copyProject,
  copyRubric,
  gameShare,
  hasPictures,
  invalid,
  localDateIn,
  ok,
  planShare,
  projectShare,
  rubricShare,
  type ClassId,
  type GameId,
  type GameModeRegistry,
  type LessonPlanId,
  type ProjectId,
  type Result,
  type RubricId,
  type SharedContentOf,
  type SharedKind,
  type SharedResource,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  GameRepository,
  IdGenerator,
  LessonPlanRepository,
  ProjectRepository,
  RubricRepository,
} from '@thp/ports';
import type { UseCaseError } from '../errors.ts';

export interface SourceDeps {
  readonly lessonPlans: LessonPlanRepository;
  readonly games: GameRepository;
  readonly rubrics: RubricRepository;
  readonly projects: ProjectRepository;
  readonly classes: ClassRepository;
  readonly gameModes: GameModeRegistry;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

/** The teacher's own work as it would be shared, with what the share form starts from. */
export interface SourceWork<K extends SharedKind> {
  readonly content: SharedContentOf<K>;
  readonly title: string;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: string | null;
  /** A game's pictures, which the share leaves out. */
  readonly hasPictures: boolean;
  /** A project's class, where it is edited; null for the other kinds. */
  readonly classId: ClassId | null;
}

export interface CopyInput {
  readonly actor: User;
  readonly resource: SharedResource;
  /** For a project: one of the teacher's classes. */
  readonly classId: ClassId | null;
  readonly timeZone: string;
}

/** How one kind of work is read for sharing and copied back; a new kind is a new entry. */
interface SharedSource<K extends SharedKind> {
  load(deps: SourceDeps, actor: User, id: string): Promise<SourceWork<K> | null>;
  copy(
    deps: SourceDeps,
    input: CopyInput,
    content: SharedContentOf<K>,
  ): Promise<Result<string, UseCaseError>>;
}

/** Who owns a new copy, and when; each kind adds its own id. */
const facts = (deps: SourceDeps, actor: User) => ({
  schoolId: actor.schoolId,
  teacherId: actor.id,
  now: deps.clock.now(),
});

const plans: SharedSource<'plan'> = {
  async load(deps, actor, id) {
    const plan = await deps.lessonPlans.findById(actor.schoolId, id as LessonPlanId);
    if (plan?.teacherId !== actor.id) return null;
    return {
      content: planShare(plan),
      title: plan.title ?? '',
      subject: null,
      grade: null,
      language: plan.language,
      hasPictures: false,
      classId: null,
    };
  },
  async copy(deps, input, content) {
    const today = localDateIn(deps.clock.now(), input.timeZone);
    const plan = copyPlan(input.resource, content, {
      ...facts(deps, input.actor),
      id: deps.ids.next() as LessonPlanId,
      today,
    });
    await deps.lessonPlans.save(plan);
    return ok(plan.id);
  },
};

const games: SharedSource<'game'> = {
  async load(deps, actor, id) {
    const game = await deps.games.findById(actor.schoolId, id as GameId);
    if (game?.teacherId !== actor.id) return null;
    return {
      content: gameShare(game),
      title: game.title,
      subject: null,
      grade: null,
      language: game.language,
      hasPictures: hasPictures(game.content),
      classId: null,
    };
  },
  async copy(deps, input, content) {
    const game = copyGame(
      input.resource,
      content,
      { ...facts(deps, input.actor), id: deps.ids.next() as GameId },
      deps.gameModes,
    );
    if (!game.ok) return game;
    await deps.games.save(game.value);
    return ok(game.value.id);
  },
};

const rubrics: SharedSource<'rubric'> = {
  async load(deps, actor, id) {
    const rubric = await deps.rubrics.findById(actor.schoolId, id as RubricId);
    if (rubric?.teacherId !== actor.id) return null;
    return {
      content: rubricShare(rubric),
      title: rubric.title,
      subject: rubric.subject,
      grade: rubric.grade,
      language: rubric.language,
      hasPictures: false,
      classId: null,
    };
  },
  async copy(deps, input, content) {
    const rubric = copyRubric(input.resource, content, {
      ...facts(deps, input.actor),
      id: deps.ids.next() as RubricId,
    });
    if (!rubric.ok) return rubric;
    await deps.rubrics.save(rubric.value);
    return ok(rubric.value.id);
  },
};

const projects: SharedSource<'project'> = {
  async load(deps, actor, id) {
    const project = await deps.projects.findById(actor.schoolId, id as ProjectId);
    if (project?.ownerId !== actor.id) return null;
    return {
      content: projectShare(project),
      title: project.title,
      subject: null,
      grade: null,
      language: project.language,
      hasPictures: false,
      classId: project.classId,
    };
  },
  async copy(deps, input, content) {
    const { actor, classId } = input;
    if (classId === null) return invalid('classId', 'required');
    const cls = await deps.classes.findById(actor.schoolId, classId);
    if (cls?.teacherId !== actor.id) return invalid('classId', 'not_allowed');
    const project = copyProject(input.resource, content, {
      ...facts(deps, actor),
      id: deps.ids.next() as ProjectId,
      classId: cls.id,
    });
    await deps.projects.save(project);
    return ok(project.id);
  },
};

export const sharedSources: { readonly [K in SharedKind]: SharedSource<K> } = {
  plan: plans,
  game: games,
  rubric: rubrics,
  project: projects,
};

/** The source for a kind, typed for any kind's content. */
export const sourceFor = (kind: SharedKind) =>
  sharedSources[kind] as unknown as SharedSource<SharedKind>;
