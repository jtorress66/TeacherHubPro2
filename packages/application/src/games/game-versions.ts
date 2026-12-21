import {
  adaptableGameText,
  adaptedGame,
  checkGameAdaptation,
  gameSourceKeyOf,
  gameVersionFor,
  invalid,
  isAdaptableGame,
  ok,
  parseMaterialSupports,
  suggestedStudents,
  withoutGameStudents,
  type AdaptedGameText,
  type Game,
  type GameId,
  type GameVersion,
  type GameVersionId,
  type Job,
  type JobFailure,
  type JobId,
  type Language,
  type MaterialSupportArea,
  type Result,
  type Student,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  Clock,
  GameAdapter,
  GameRepository,
  GameVersionRepository,
  JobQueue,
  SampleSchoolRepository,
  SchoolRepository,
  StudentProfileRepository,
  StudentRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import { findOwnGame, type GameRef } from './game-access.ts';

export const gameAdaptationJobKind = 'game.adapt';

interface GameAdaptationPayload {
  readonly gameId: GameId;
  readonly areas: readonly MaterialSupportArea[];
  readonly language: Language;
}

interface GameAdaptationResult {
  readonly gameId: GameId;
  readonly areas: readonly MaterialSupportArea[];
  /** The original's wording the draft was written from. */
  readonly sourceKey: string;
  readonly text: AdaptedGameText;
}

/** The game as this student plays it: their approved version's wording, if they have one. */
export async function studentGame(
  deps: { readonly gameVersions: GameVersionRepository },
  game: Game,
  studentId: StudentId,
): Promise<Game> {
  if (!isAdaptableGame(game)) return game;
  const versions = await deps.gameVersions.listByGame(game.schoolId, game.id);
  const version = gameVersionFor(game, versions, studentId);
  return version === null ? game : adaptedGame(game, version.text);
}

/**
 * Asks the AI for a version of a game written for areas of need. For the game's teacher (or a
 * school admin); needs AI access, a class to choose students from, and wording that may change
 * (pairs and groups keep theirs).
 */
export class RequestGameAdaptation {
  constructor(
    private readonly deps: {
      readonly games: GameRepository;
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: GameRef & { readonly areas: readonly string[] },
  ): Promise<Result<Job, UseCaseError>> {
    const game = await findOwnGame(this.deps.games, input);
    if (!game.ok) return game;
    const areas = parseMaterialSupports('areas', input.areas);
    if (!areas.ok) return areas;
    if (areas.value.length === 0) return invalid('areas', 'required');
    if (!isAdaptableGame(game.value)) return fail('game_not_adaptable');
    if (game.value.classId === null) return fail('game_not_shared');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: GameAdaptationPayload = {
      gameId: game.value.id,
      areas: areas.value,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: gameAdaptationJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the version from the game as it is when the job runs. The AI is sent the title, the
 * kind, the areas and the wording only: never answers, explanations, students or the class.
 */
export class GameAdaptationHandler implements JobHandler {
  readonly kind = gameAdaptationJobKind;

  constructor(
    private readonly deps: { readonly games: GameRepository; readonly gameAdapter: GameAdapter },
  ) {}

  async handle(job: Job): Promise<Result<GameAdaptationResult, { readonly code: JobFailure }>> {
    const { gameId, areas, language } = job.payload as GameAdaptationPayload;
    const game = await this.deps.games.findById(job.schoolId, gameId);
    const text = game === null ? null : adaptableGameText(game);
    if (game === null || text === null) return { ok: false, error: { code: 'failed' } };
    const adapted = await this.deps.gameAdapter.adapt({ title: game.title, areas, language, text });
    if (!adapted.ok) return adapted;
    const checked = checkGameAdaptation(game, adapted.value);
    if (!checked.ok) return { ok: false, error: { code: 'invalid_output' } };
    return ok({ gameId, areas, sourceKey: gameSourceKeyOf(game), text: checked.value });
  }
}

/** A finished draft beside its original, with the game's class to choose students from. */
export interface GameAdaptationDraft {
  readonly game: Game;
  readonly areas: readonly MaterialSupportArea[];
  readonly text: AdaptedGameText;
  /** False once the teacher has changed the original's wording: it must be drafted again. */
  readonly current: boolean;
  readonly students: readonly Student[];
  /** Students whose supports fall in the chosen areas, for the teacher to confirm or change. */
  readonly suggested: readonly StudentId[];
}

interface DraftDeps {
  readonly games: GameRepository;
  readonly jobs: JobQueue;
  readonly students: StudentRepository;
  readonly studentProfiles: StudentProfileRepository;
}

async function openDraft(
  deps: DraftDeps,
  actor: User,
  jobId: JobId,
): Promise<Result<GameAdaptationDraft, UseCaseError>> {
  const job = await deps.jobs.findForOwner(actor.schoolId, actor.id, jobId);
  if (job?.kind !== gameAdaptationJobKind || job.status !== 'completed') return fail('not_found');
  const result = job.result as GameAdaptationResult;
  const game = await findOwnGame(deps.games, { actor, gameId: result.gameId });
  if (!game.ok) return fail('not_found');
  const { classId, schoolId } = game.value;
  const students = classId === null ? [] : await deps.students.listByClass(schoolId, classId);
  const profiles = await deps.studentProfiles.findByIds(
    schoolId,
    students.map((student) => student.id),
  );
  const suggested = suggestedStudents(
    result.areas,
    profiles.map((profile) => ({ studentId: profile.id, supports: profile.supports })),
  );
  return ok({
    game: game.value,
    areas: result.areas,
    text: result.text,
    current: gameSourceKeyOf(game.value) === result.sourceKey,
    students,
    suggested: students.map((s) => s.id).filter((id) => suggested.includes(id)),
  });
}

/** Opens the AI's draft for the teacher who asked; anyone else finds nothing. */
export class GetGameAdaptationDraft {
  constructor(private readonly deps: DraftDeps) {}

  execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
  }): Promise<Result<GameAdaptationDraft, UseCaseError>> {
    return openDraft(this.deps, input.actor, input.jobId);
  }
}

/**
 * Saves the teacher's checked (and perhaps edited) version for the students they chose from the
 * game's class, moves those students out of any other version of the game, and logs the approval.
 */
export class ApproveGameAdaptation {
  constructor(
    private readonly deps: DraftDeps &
      ApprovalLogDeps & { readonly gameVersions: GameVersionRepository },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
    readonly text: AdaptedGameText;
    readonly studentIds: readonly StudentId[];
  }): Promise<Result<GameVersion, UseCaseError>> {
    const draft = await openDraft(this.deps, input.actor, input.jobId);
    if (!draft.ok) return draft;
    const { game } = draft.value;
    if (!draft.value.current) return fail('game_changed');
    const checked = checkGameAdaptation(game, input.text);
    if (!checked.ok) return fail('game_adaptation_invalid');
    const chosen = [...new Set(input.studentIds)];
    if (chosen.length === 0) return fail('empty_group');
    const roster = new Set<string>(draft.value.students.map((student) => student.id));
    if (!chosen.every((id) => roster.has(id))) return fail('not_found');
    for (const other of await this.deps.gameVersions.listByGame(game.schoolId, game.id)) {
      if (other.studentIds.some((id) => chosen.includes(id))) {
        await this.deps.gameVersions.save(withoutGameStudents(other, chosen));
      }
    }
    const version: GameVersion = {
      id: this.deps.ids.next() as GameVersionId,
      schoolId: game.schoolId,
      gameId: game.id,
      areas: draft.value.areas,
      text: checked.value,
      studentIds: chosen,
      sourceKey: gameSourceKeyOf(game),
      approvedBy: input.actor.id,
      approvedAt: this.deps.clock.now(),
    };
    await this.deps.gameVersions.save(version);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_game_version_approved',
      schoolId: game.schoolId,
      targetId: game.id,
      classId: game.classId,
      count: chosen.length,
    });
    return ok(version);
  }
}

/** A version, and whether it still applies (false once the original's wording changed). */
export interface ListedGameVersion {
  readonly version: GameVersion;
  readonly current: boolean;
}

interface VersionDeps {
  readonly games: GameRepository;
  readonly gameVersions: GameVersionRepository;
}

/** A game's approved versions, oldest first, for its teacher. */
export class ListGameVersions {
  constructor(private readonly deps: VersionDeps) {}

  async execute(input: GameRef): Promise<Result<readonly ListedGameVersion[], UseCaseError>> {
    const game = await findOwnGame(this.deps.games, input);
    if (!game.ok) return game;
    const key = gameSourceKeyOf(game.value);
    const versions = await this.deps.gameVersions.listByGame(game.value.schoolId, game.value.id);
    return ok(versions.map((version) => ({ version, current: version.sourceKey === key })));
  }
}

/** Removes a version; its students play the original again. */
export class DeleteGameVersion {
  constructor(private readonly deps: VersionDeps) {}

  async execute(
    input: GameRef & { readonly versionId: GameVersionId },
  ): Promise<Result<true, UseCaseError>> {
    const game = await findOwnGame(this.deps.games, input);
    if (!game.ok) return game;
    const version = await this.deps.gameVersions.findById(game.value.schoolId, input.versionId);
    if (version?.gameId !== game.value.id) return fail('not_found');
    await this.deps.gameVersions.delete(game.value.schoolId, version.id);
    return ok(true);
  }
}
