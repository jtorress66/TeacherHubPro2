'use client';

import { useState, type ComponentType } from 'react';
import type { GameModeId, RoundView } from '@thp/domain';
import type { GameRound, RoundResult } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import type {
  FinishReply,
  FinishRoundInput,
  RoundReply,
  StartRoundInput,
} from '../app/_lib/game-actions.ts';
import {
  FillBlanksRound,
  FlashcardsRound,
  MatchingRound,
  MemoryRound,
} from './game-modes/card-modes.tsx';
import { QuizRound, TimeAttackRound, TrueFalseRound } from './game-modes/choice-modes.tsx';
import { accessFor, PictureSourceProvider, type PicturePlace } from './game-picture.tsx';
import { CrosswordRound, WordSearchRound } from './game-modes/grid-modes.tsx';
import { DragDropRound, SequenceRound } from './game-modes/order-modes.tsx';
import type { RendererProps } from './game-modes/renderer.ts';
import { RoundReview } from './round-review.tsx';

/** One player per mode: a new mode adds an entry here, never a branch. */
const renderers: {
  readonly [M in GameModeId]: ComponentType<RendererProps<Extract<RoundView, { mode: M }>>>;
} = {
  quiz: QuizRound,
  time_attack: TimeAttackRound,
  true_false: TrueFalseRound,
  fill_blanks: FillBlanksRound,
  flashcards: FlashcardsRound,
  matching: MatchingRound,
  memory: MemoryRound,
  word_search: WordSearchRound,
  crossword: CrosswordRound,
  sequence: SequenceRound,
  drag_drop: DragDropRound,
};

/** After a round: practise what was missed, or (after practice) say all are right now. */
function PracticeChoices(props: {
  readonly locale: Locale;
  readonly practising: boolean;
  readonly missed: readonly number[] | null;
  readonly busy: boolean;
  readonly onPractise: (missed: readonly number[]) => void;
}) {
  const t = createTranslator(props.locale);
  const { missed } = props;
  if (missed === null) return null;
  if (missed.length === 0) {
    return props.practising ? (
      <p role="status" className="notice">
        {t('gamePlay.practiceAllRight')}
      </p>
    ) : null;
  }
  return (
    <button
      type="button"
      className="button"
      disabled={props.busy}
      onClick={() => {
        props.onPractise(missed);
      }}
    >
      {t(props.practising ? 'gamePlay.practiseStillMissed' : 'gamePlay.practiseMissed', {
        count: missed.length,
      })}
    </button>
  );
}

function Round(props: RendererProps<RoundView>) {
  const Renderer = renderers[props.view.mode] as ComponentType<RendererProps<RoundView>>;
  return <Renderer {...props} />;
}

/**
 * Plays a game: the round comes from the server without its answers, and the answers go back to
 * be scored there. Play again asks for a new round (a new shuffle), free. After a round, the
 * player can practise only the items they missed; practice is never saved and never counts.
 */
export function GamePlayer(props: {
  readonly locale: Locale;
  readonly initial: GameRound;
  readonly preview: boolean;
  /** Where this player opens the game's pictures (their link's or account's address, or ticket). */
  readonly pictures: PicturePlace;
  readonly start: (input: StartRoundInput) => Promise<RoundReply>;
  readonly finish: (input: FinishRoundInput) => Promise<FinishReply>;
  /** False where only practice is offered (after a live game); full rounds by default. */
  readonly fullRounds?: boolean;
}) {
  const t = createTranslator(props.locale);
  const modeName = (mode: GameModeId) => t(`gameModes.${mode}`);
  const [round, setRound] = useState(props.initial);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [result, setResult] = useState<RoundResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const begin = async (mode: GameModeId, practice?: readonly number[]) => {
    setBusy(true);
    const reply = await props.start({
      gameId: round.gameId,
      mode,
      ...(practice === undefined ? {} : { practice: [...practice] }),
    });
    setBusy(false);
    setFailed(!reply.ok);
    if (!reply.ok) return;
    setRound(reply.round);
    setResult(null);
    setStartedAt(Date.now());
  };

  const done = async (answers: unknown) => {
    setBusy(true);
    const reply = await props.finish({
      gameId: round.gameId,
      mode: round.mode,
      seed: round.seed,
      answers,
      durationMs: Date.now() - startedAt,
      ...(round.practice === null ? {} : { practice: [...round.practice] }),
    });
    setBusy(false);
    setFailed(!reply.ok);
    if (reply.ok) setResult(reply.result);
  };

  return (
    <PictureSourceProvider access={accessFor(props.pictures)}>
      <div className="stack game-player" lang={round.language}>
        {props.preview ? <p className="chip">{t('gamePlay.previewNote')}</p> : null}
        {round.practice === null ? null : (
          <p className="notice practice-note">{t('gamePlay.practiceNote')}</p>
        )}
        {round.modes.length > 1 ? (
          <div className="field">
            <label htmlFor="game-mode">{t('gamePlay.chooseMode')}</label>
            <select
              id="game-mode"
              value={round.mode}
              disabled={busy}
              onChange={(event) => {
                void begin(event.target.value as GameModeId);
              }}
            >
              {round.modes.map((mode) => (
                <option key={mode} value={mode}>
                  {modeName(mode)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="muted">{modeName(round.mode)}</p>
        )}
        {failed ? (
          <p role="alert" className="alert">
            {t('gamePlay.error')}
          </p>
        ) : null}
        {result === null ? (
          <Round
            key={`${round.mode}-${String(round.seed)}`}
            view={round.view}
            locale={props.locale}
            onDone={(answers) => {
              if (!busy) void done(answers);
            }}
          />
        ) : (
          <div className="stack">
            <p role="status" className="game-result">
              {t('gamePlay.result', {
                score: result.score,
                total: result.total,
                percent: result.percent,
              })}
            </p>
            <RoundReview locale={props.locale} items={result.review} />
            <PracticeChoices
              locale={props.locale}
              practising={round.practice !== null}
              missed={result.missed}
              busy={busy}
              onPractise={(missed) => {
                void begin(round.mode, missed);
              }}
            />
            {props.fullRounds === false ? null : (
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => {
                  void begin(round.mode);
                }}
              >
                {t('gamePlay.playAgain')}
              </button>
            )}
          </div>
        )}
      </div>
    </PictureSourceProvider>
  );
}
