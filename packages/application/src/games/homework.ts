import {
  gameVersionFor,
  closeHomework,
  contentLabels,
  createGameHomework,
  err,
  homeworkProgress,
  homeworkState,
  mostMissedItems,
  ok,
  reopenHomework,
  type ClassId,
  type Game,
  type GameHomework,
  type GameHomeworkId,
  type GameId,
  type GamePlay,
  type HomeworkState,
  type HomeworkStatus,
  type Result,
  type SchoolId,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  Clock,
  GameHomeworkRepository,
  GamePlayRepository,
  GameRepository,
  GameVersionRepository,
  IdGenerator,
  StudentRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { findOwnGame, type GameRef } from './game-access.ts';

interface HomeworkDeps {
  readonly games: GameRepository;
  readonly gameHomework: GameHomeworkRepository;
  readonly clock: Clock;
}

/** Sets a class game as homework, due at a date and time. Grading stays the game's own setting. */
export class AssignGameHomework {
  constructor(private readonly deps: HomeworkDeps & { readonly ids: IdGenerator }) {}

  async execute(
    input: GameRef & { readonly dueAt: Date },
  ): Promise<Result<GameHomework, UseCaseError>> {
    const game = await findOwnGame(this.deps.games, input);
    if (!game.ok) return game;
    const { classId } = game.value;
    if (classId === null) return err({ field: 'classId', code: 'required' });
    const homework = createGameHomework({
      id: this.deps.ids.next() as GameHomeworkId,
      schoolId: game.value.schoolId,
      gameId: game.value.id,
      classId,
      teacherId: input.actor.id,
      assignedAt: this.deps.clock.now(),
      dueAt: input.dueAt,
    });
    if (!homework.ok) return homework;
    await this.deps.gameHomework.save(homework.value);
    return ok(homework.value);
  }
}

interface HomeworkRef {
  readonly actor: User;
  readonly homeworkId: GameHomeworkId;
}

/** Homework in the actor's school whose game they may manage, with that game. */
async function ownHomework(
  deps: HomeworkDeps,
  { actor, homeworkId }: HomeworkRef,
): Promise<Result<{ homework: GameHomework; game: Game }, UseCaseError>> {
  const homework = await deps.gameHomework.findById(actor.schoolId, homeworkId);
  if (homework === null) return fail('not_found');
  const game = await findOwnGame(deps.games, { actor, gameId: homework.gameId });
  return game.ok ? ok({ homework, game: game.value }) : game;
}

/** Stops the homework: plays after this no longer count for it. */
export class CloseGameHomework {
  constructor(private readonly deps: HomeworkDeps) {}

  async execute(input: HomeworkRef): Promise<Result<GameHomework, UseCaseError>> {
    const found = await ownHomework(this.deps, input);
    if (!found.ok) return found;
    const closed = closeHomework(found.value.homework, this.deps.clock.now());
    await this.deps.gameHomework.save(closed);
    return ok(closed);
  }
}

export class ReopenGameHomework {
  constructor(private readonly deps: HomeworkDeps) {}

  async execute(input: HomeworkRef): Promise<Result<GameHomework, UseCaseError>> {
    const found = await ownHomework(this.deps, input);
    if (!found.ok) return found;
    const reopened = reopenHomework(found.value.homework);
    await this.deps.gameHomework.save(reopened);
    return ok(reopened);
  }
}

/** Deletes the homework only; the game and its plays stay. */
export class DeleteGameHomework {
  constructor(private readonly deps: HomeworkDeps) {}

  async execute(input: HomeworkRef): Promise<Result<true, UseCaseError>> {
    const found = await ownHomework(this.deps, input);
    if (!found.ok) return found;
    await this.deps.gameHomework.delete(found.value.homework.schoolId, found.value.homework.id);
    return ok(true);
  }
}

interface ProgressDeps extends HomeworkDeps {
  readonly gamePlays: GamePlayRepository;
  readonly students: StudentRepository;
}

/** The class roster and the game's plays by its students. */
async function classPlays(deps: ProgressDeps, homework: GameHomework) {
  const roster = await deps.students.listByClass(homework.schoolId, homework.classId);
  const ids = new Set<string>(roster.map((student) => student.id));
  const plays = (await deps.gamePlays.listByGame(homework.schoolId, homework.gameId)).filter(
    (play) => ids.has(play.studentId),
  );
  return { roster, plays };
}

export interface HomeworkSummary {
  readonly homework: GameHomework;
  readonly state: HomeworkState;
  readonly done: number;
  readonly late: number;
  readonly notStarted: number;
}

/** A game's homework, newest first, with how many students are done, late or not started. */
export class ListGameHomework {
  constructor(private readonly deps: ProgressDeps) {}

  async execute(input: GameRef): Promise<Result<readonly HomeworkSummary[], UseCaseError>> {
    const game = await findOwnGame(this.deps.games, input);
    if (!game.ok) return game;
    const now = this.deps.clock.now();
    const all = await this.deps.gameHomework.listByGame(game.value.schoolId, game.value.id);
    const summaries = [];
    for (const homework of all) {
      const { roster, plays } = await classPlays(this.deps, homework);
      const rows = homeworkProgress(
        homework,
        roster.map((student) => student.id),
        plays,
      );
      const count = (status: HomeworkStatus) => rows.filter((row) => row.status === status).length;
      summaries.push({
        homework,
        state: homeworkState(homework, now),
        done: count('done'),
        late: count('late'),
        notStarted: count('not_started'),
      });
    }
    return ok(summaries);
  }
}

export interface HomeworkProgress {
  readonly homework: GameHomework;
  readonly gameTitle: string;
  readonly state: HomeworkState;
  /** Each roster student, by full name (the teacher's view). */
  readonly students: readonly {
    readonly studentId: StudentId;
    readonly name: string;
    readonly status: HomeworkStatus;
    readonly attempts: number;
    readonly bestPercent: number | null;
    readonly firstPlayedAt: Date | null;
    /** Plays an adapted version of the game (learning differences); shown to the teacher only. */
    readonly adapted: boolean;
  }[];
  /** The questions most students missed on their first try: counts only, no names. */
  readonly mostMissed: readonly { readonly label: string; readonly students: number }[];
}

const mostMissedShown = 5;

/** The teacher's page for one homework. */
export class GetHomeworkProgress {
  constructor(
    private readonly deps: ProgressDeps & { readonly gameVersions: GameVersionRepository },
  ) {}

  async execute(input: HomeworkRef): Promise<Result<HomeworkProgress, UseCaseError>> {
    const found = await ownHomework(this.deps, input);
    if (!found.ok) return found;
    const { homework, game } = found.value;
    const { roster, plays } = await classPlays(this.deps, homework);
    const rows = homeworkProgress(
      homework,
      roster.map((student) => student.id),
      plays,
    );
    const labels = contentLabels(game.content);
    const versions = await this.deps.gameVersions.listByGame(game.schoolId, game.id);
    return ok({
      homework,
      gameTitle: game.title,
      state: homeworkState(homework, this.deps.clock.now()),
      students: rows.map((row, index) => {
        const student = roster[index];
        const name = student === undefined ? '' : `${student.firstName} ${student.lastName}`;
        return { ...row, name, adapted: gameVersionFor(game, versions, row.studentId) !== null };
      }),
      mostMissed: mostMissedItems(homework, plays)
        .slice(0, mostMissedShown)
        .map((row) => ({ label: labels[row.item] ?? '', students: row.students })),
    });
  }
}

/** A homework game as a student or their family sees it (open or late; closed ones are gone). */
export interface StudentHomework {
  readonly id: GameHomeworkId;
  readonly gameId: GameId;
  readonly title: string;
  readonly dueAt: Date;
  readonly state: Exclude<HomeworkState, 'closed'>;
  readonly status: HomeworkStatus;
}

/** The class's open homework for one student, soonest due first. */
export async function studentHomework(
  deps: {
    readonly gameHomework: GameHomeworkRepository;
    readonly gamePlays: GamePlayRepository;
  },
  where: { readonly schoolId: SchoolId; readonly classId: ClassId; readonly studentId: StudentId },
  games: readonly Pick<Game, 'id' | 'title'>[],
  now: Date,
): Promise<StudentHomework[]> {
  const all = await deps.gameHomework.listByClass(where.schoolId, where.classId);
  const rows: StudentHomework[] = [];
  for (const homework of all) {
    const state = homeworkState(homework, now);
    const game = games.find((g) => g.id === homework.gameId);
    if (state === 'closed' || game === undefined) continue;
    const plays: readonly GamePlay[] = (
      await deps.gamePlays.listByGame(where.schoolId, homework.gameId)
    ).filter((play) => play.studentId === where.studentId);
    const [row] = homeworkProgress(homework, [where.studentId], plays);
    rows.push({
      id: homework.id,
      gameId: game.id,
      title: game.title,
      dueAt: homework.dueAt,
      state,
      status: row?.status ?? 'not_started',
    });
  }
  return rows;
}
