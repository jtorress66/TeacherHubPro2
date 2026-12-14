import type { LiveView } from '@thp/application';
import { teamColours, teamsOf, type TeamColour } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

export const colourOf = (team: number | null): TeamColour | undefined =>
  team === null ? undefined : teamColours[team];

/** A team's translated name, e.g. "Blue team". */
export function teamName(team: number | null, locale: Locale): string {
  const colour = colourOf(team);
  return colour === undefined ? '' : createTranslator(locale)(`live.team_${colour}`);
}

/** A team's name on its colour; the name is always written, so colour is never the only cue. */
export function TeamBadge(props: { readonly team: number | null; readonly locale: Locale }) {
  const colour = colourOf(props.team);
  if (colour === undefined) return null;
  return <span className={`team-badge team-${colour}`}>{teamName(props.team, props.locale)}</span>;
}

/** Teams by their members' average points, made to be projected. */
export function TeamBoard({ view, locale }: { readonly view: LiveView; readonly locale: Locale }) {
  const t = createTranslator(locale);
  if (view.teams.length === 0) return null;
  return (
    <>
      <h3>{t('live.teamBoard')}</h3>
      <ol className="live-board team-board" aria-label={t('live.teamBoard')}>
        {view.teams.map((row) => (
          <li key={row.team}>
            <span className="live-rank">{row.rank}</span>
            <span className="live-name">
              <TeamBadge team={row.team} locale={locale} />{' '}
              <span className="muted">{t('live.teamMembers', { count: row.members })}</span>
            </span>
            <span className="live-score">{t('live.teamAverage', { points: row.score })}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

/** The lobby with teams: each team's players under its name. */
export function TeamLobby(props: {
  readonly view: LiveView;
  readonly locale: Locale;
  readonly onRemove: (playerId: string) => void;
}) {
  const t = createTranslator(props.locale);
  return (
    <div className="live-teams">
      {teamsOf(props.view.teamCount).map((_, team) => {
        const name = teamName(team, props.locale);
        const members = props.view.players.filter((p) => p.team === team);
        return (
          <section key={name} className="live-team">
            <h2>
              <TeamBadge team={team} locale={props.locale} />
            </h2>
            <ul className="live-players" aria-label={name}>
              {members.map((player) => (
                <li key={player.id}>
                  <span>{player.firstName}</span>
                  <button
                    type="button"
                    className="link-button"
                    aria-label={t('live.remove', { name: player.firstName })}
                    onClick={() => {
                      props.onRemove(player.id);
                    }}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
