import {
  liveQuestions,
  liveTools,
  questionTimeFor,
  type Game,
  type GameModeRegistry,
  type LivePlayer,
  type LiveSession,
} from '@thp/domain';
import type { GameVersionRepository } from '@thp/ports';
import { studentGame } from '../games/game-versions.ts';
import type { LiveSupportDeps } from './live-supports.ts';

interface QuestionTimeDeps extends LiveSupportDeps {
  readonly gameModes: GameModeRegistry;
  readonly gameVersions: GameVersionRepository;
}

/**
 * The session with the time its question on screen really has: longer for the whole class when a
 * player has read-aloud or extra time. Worked out from who was playing when the question started,
 * so it stays the same while the question is on screen. Never saved: the teacher's choice stands.
 */
export async function withQuestionTime(
  deps: QuestionTimeDeps,
  session: LiveSession,
  game: Game,
  players: readonly LivePlayer[],
): Promise<LiveSession> {
  const started = session.questionStartedAt;
  if (session.status !== 'question' || started === null) return session;
  const school = await deps.schools.findById(session.schoolId);
  if (school?.preview !== true) return session;
  const playing = players.filter(
    (p) => p.removedAt === null && p.joinedAt.getTime() <= started.getTime(),
  );
  const profiles = await deps.studentProfiles.findByIds(
    session.schoolId,
    playing.map((p) => p.studentId),
  );
  const needs = await Promise.all(
    profiles.map(async (profile) => {
      const tools = liveTools(profile.supports);
      if (!tools.readAloud) return { tools, parts: [] };
      // What this student hears: their adapted version's wording, if they have one.
      const theirs = await studentGame(deps, game, profile.id);
      const question = liveQuestions(theirs, session.mode, session.seed, deps.gameModes)?.[
        session.current
      ];
      return {
        tools,
        parts: question === undefined ? [] : [question.prompt, ...question.options],
      };
    }),
  );
  return { ...session, questionSeconds: questionTimeFor(session.questionSeconds, needs) };
}
