import type { GameVersion } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { deleteGameVersionAction } from '../app/_lib/game-version-actions.ts';
import { RequestGameAdaptationForm } from './game-adaptation-forms.tsx';
import { Hidden } from './form-fields.tsx';

/**
 * Learning differences: the game's adapted versions (who plays each, and whether it is paused
 * because the original changed), and the form that drafts a new one. Pairs and groups keep their
 * wording; a game not shared with a class has no students to choose.
 */
export function GameVersions(props: {
  readonly locale: Locale;
  readonly gameId: string;
  readonly state: 'ready' | 'not_adaptable' | 'not_shared';
  readonly versions: readonly { readonly version: GameVersion; readonly current: boolean }[];
  readonly nameOf: ReadonlyMap<string, string>;
  readonly outcome: 'saved' | 'deleted' | null;
}) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack" aria-labelledby="versions-heading">
      <h2 id="versions-heading">{t('skills.versionsTitle')}</h2>
      <p className="hint">{t('skills.gameVersionsIntro')}</p>
      {props.outcome === null ? null : (
        <p role="status" className="notice">
          {t(props.outcome === 'saved' ? 'skills.versionsSaved' : 'skills.versionsDeleted')}
        </p>
      )}
      {props.state === 'not_adaptable' ? (
        <p className="muted">{t('skills.gameVersionsKept')}</p>
      ) : props.versions.length === 0 ? (
        <p className="muted">{t('skills.versionsNone')}</p>
      ) : (
        <ul className="version-list">
          {props.versions.map(({ version, current }) => {
            const areas = version.areas.map((area) => t(`skills.supportArea_${area}`)).join(', ');
            const names = version.studentIds
              .map((id) => props.nameOf.get(id))
              .filter((name) => name !== undefined);
            return (
              <li
                key={version.id}
                className="stack-tight"
                data-state={current ? 'current' : 'paused'}
              >
                <strong>{t('skills.versionsFor', { areas })}</strong>
                <span>
                  {names.length === 0
                    ? t('skills.versionsNoStudents')
                    : t('skills.versionsStudents', { names: names.join('; ') })}
                </span>
                {current ? (
                  <span className="chip support-page-chip">{t('skills.versionsInUse')}</span>
                ) : (
                  <p className="notice">{t('skills.gameVersionsPaused')}</p>
                )}
                <form action={deleteGameVersionAction}>
                  <Hidden
                    values={{ locale: props.locale, gameId: props.gameId, versionId: version.id }}
                  />
                  <button type="submit" className="button secondary small">
                    {t('skills.versionsDelete')}
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
      {props.state === 'ready' ? (
        <RequestGameAdaptationForm locale={props.locale} gameId={props.gameId} />
      ) : null}
      {props.state === 'not_shared' ? (
        <p className="notice">{t('skills.gameVersionsShareFirst')}</p>
      ) : null}
    </section>
  );
}
