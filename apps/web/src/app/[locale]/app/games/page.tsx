import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { Fold } from '../../../../components/fold.tsx';
import { GameDraftForm, GameEditor } from '../../../../components/game-forms.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import { gameStart } from '../../../../server/support-plan-links.ts';
import { TrialAiNotice } from '../../../../components/trial-ai-notice.tsx';

export const metadata: Metadata = { title: 'TeacherHubPro' };

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Educational games: the teacher's games, a new one typed in, or one written with AI. A support
 * plan's "Make the game" link fills in the AI form's topic, subject and grade.
 */
export default async function GamesPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  const app = getAppContainer();
  const book = await app.getStandardsBook.execute({ actor: user });
  const games = await app.listGames.execute({ actor: user });
  const classes = await app.listClasses.execute({ actor: user });
  const suggestions = await app.listPlannedStandards.execute({ actor: user });
  const start = gameStart(await props.searchParams);

  return (
    <section className="stack">
      <h1>{t('games.title')}</h1>
      <TrialAiNotice locale={locale} />
      <p>{t('games.intro')}</p>
      <p>
        <Link href={`/${locale}/help/games`}>{t('gamesGuide.appLink')}</Link>
      </p>
      <h2>{t('games.list')}</h2>
      {games.length === 0 ? (
        <p>{t('games.empty')}</p>
      ) : (
        <ul className="list" aria-label={t('games.list')}>
          {games.map((game) => (
            <li key={game.id}>
              <Link href={`/${locale}/app/games/${game.id}`}>{game.title}</Link>{' '}
              <span className="chip">{t(`gameModes.${game.mode}`)}</span>
            </li>
          ))}
        </ul>
      )}
      <h2>{t('games.newGame')}</h2>
      <div className="card stack">
        <h3 id="ai-game">{t('games.aiTitle')}</h3>
        <p>{t('games.aiIntro')}</p>
        {start.topic === undefined ? null : (
          <p className="notice" role="status">
            {t('games.prefilled')}
          </p>
        )}
        <GameDraftForm
          locale={locale}
          {...start}
          standardsList={{
            main: school.standardsList,
            ownName: book.lists.own?.name ?? null,
          }}
          learningSupports={school.preview}
        />
      </div>
      <Fold title={t('games.byHand')}>
        <GameEditor
          suggestions={suggestions}
          locale={locale}
          classes={classes.map((cls) => ({ id: cls.id, name: cls.name }))}
          values={{ title: '', mode: 'quiz', content: '', classId: null, language: locale }}
        />
      </Fold>
    </section>
  );
}
