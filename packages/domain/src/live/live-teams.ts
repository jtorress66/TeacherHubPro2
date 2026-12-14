import { standingOf, type LiveAnswer, type LivePlayer } from './live-player.ts';

/** Teams are named by colour, translated on screen; a session uses the first `teamCount`. */
export const teamColours = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'] as const;
export type TeamColour = (typeof teamColours)[number];

export const teamCountRange = { min: 2, max: teamColours.length } as const;

export const teamsOf = (teamCount: number | null): TeamColour[] =>
  teamColours.slice(0, teamCount ?? 0);

const activeOf = (players: readonly LivePlayer[]) => players.filter((p) => p.removedAt === null);

function membersByTeam(teamCount: number, players: readonly LivePlayer[]): LivePlayer[][] {
  const teams = Array.from({ length: teamCount }, (): LivePlayer[] => []);
  for (const player of activeOf(players)) {
    if (player.team !== null) teams[player.team]?.push(player);
  }
  return teams;
}

/** The team a joining player is put on: the one with the fewest players, the first on a tie. */
export function teamForNewPlayer(
  teamCount: number | null,
  players: readonly LivePlayer[],
): number | null {
  if (teamCount === null) return null;
  const sizes = membersByTeam(teamCount, players).map((members) => members.length);
  return sizes.indexOf(Math.min(...sizes));
}

export interface TeamRow {
  readonly team: number;
  readonly rank: number;
  readonly members: number;
  /** The members' average points, rounded, so a smaller team is not at a disadvantage. */
  readonly score: number;
  readonly correct: number;
}

/** Teams by average score, then by team number; teams with nobody on them come last. */
export function teamLeaderboard(
  teamCount: number | null,
  players: readonly LivePlayer[],
  answers: readonly LiveAnswer[],
): TeamRow[] {
  if (teamCount === null) return [];
  return membersByTeam(teamCount, players)
    .map((members, team) => {
      const standings = members.map((p) => standingOf(p.id, answers));
      const total = standings.reduce((sum, s) => sum + s.score, 0);
      return {
        team,
        members: members.length,
        score: members.length === 0 ? 0 : Math.round(total / members.length),
        correct: standings.reduce((sum, s) => sum + s.correct, 0),
      };
    })
    .sort(
      (a, b) =>
        Number(b.members > 0) - Number(a.members > 0) || b.score - a.score || a.team - b.team,
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
