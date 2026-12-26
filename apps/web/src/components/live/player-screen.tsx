'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import type { LiveQuestion, LiveStyle, LiveTools } from '@thp/domain';
import type { GameRound, LiveView } from '@thp/application';
import { BoldText } from '../bold-text.tsx';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  finishLivePracticeAction,
  finishSelfPacedRoundAction,
  startLivePracticeAction,
  startSelfPacedRoundAction,
} from '../../app/_lib/live-actions.ts';
import { liveReadParts, questionPart } from '../../server/live-read-parts.ts';
import { choicesFrom } from '../../server/reading-choices.ts';
import { GamePlayer } from '../game-player.tsx';
import { MathTools } from '../math-tools.tsx';
import { ReadAloud } from '../read-aloud.tsx';
import { ReadingTools } from '../reading-tools.tsx';
import { RevealExplanation } from './reveal-explanation.tsx';
import { AnswerOptions } from './answer-options.tsx';
import { SliderAnswerForm, TypedAnswerForm } from '../answer-inputs.tsx';
import { useCountdown, useLiveSocket } from './use-live-socket.ts';
import { LivePicture } from '../game-picture.tsx';
import { colourOf, teamName } from './teams.tsx';

/** The math aids the student's teacher chose, folded away until needed; nothing without them. */
function PlayerMathTools(props: { readonly locale: Locale; readonly tools: LiveTools | null }) {
  const { tools } = props;
  if (tools === null || !(tools.calculator || tools.numberLine || tools.timesTable)) return null;
  return (
    <MathTools
      locale={props.locale}
      calculator={tools.calculator}
      numberLine={tools.numberLine}
      timesTable={tools.timesTable}
    />
  );
}

/** A self-paced session: the student plays the game with the regular player. */
function SelfPaced(props: {
  readonly locale: Locale;
  readonly ticket: string;
  readonly tools: LiveTools | null;
  /** After a round is saved, so the host's table shows it. */
  readonly onFinished: () => void;
}) {
  const [round, setRound] = useState<GameRound | null>(null);
  useEffect(() => {
    void startSelfPacedRoundAction(props.ticket, { gameId: 'self-paced' }).then((reply) => {
      if (reply.ok) setRound(reply.round);
    });
  }, [props.ticket]);
  if (round === null) return null;
  return (
    <>
      <GamePlayer
        locale={props.locale}
        initial={round}
        preview={false}
        pictures={{ ticket: props.ticket }}
        start={startSelfPacedRoundAction.bind(null, props.ticket)}
        finish={async (input) => {
          const reply = await finishSelfPacedRoundAction(props.ticket, input);
          if (reply.ok) props.onFinished();
          return reply;
        }}
      />
      <PlayerMathTools locale={props.locale} tools={props.tools} />
    </>
  );
}

/** After a live game: practise the questions missed on the phone, calmly; nothing is saved. */
function LivePractice(props: {
  readonly locale: Locale;
  readonly ticket: string;
  readonly missed: readonly number[] | null;
  readonly tools: LiveTools | null;
}) {
  const t = createTranslator(props.locale);
  const [round, setRound] = useState<GameRound | null>(null);
  const [busy, setBusy] = useState(false);
  const { missed } = props;
  if (missed === null || missed.length === 0) return null;
  if (round !== null) {
    return (
      <>
        <GamePlayer
          locale={props.locale}
          initial={round}
          preview={false}
          fullRounds={false}
          pictures={{ ticket: props.ticket }}
          start={startLivePracticeAction.bind(null, props.ticket)}
          finish={finishLivePracticeAction.bind(null, props.ticket)}
        />
        <PlayerMathTools locale={props.locale} tools={props.tools} />
      </>
    );
  }
  return (
    <button
      type="button"
      className="button large"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void startLivePracticeAction(props.ticket, {
          gameId: 'live',
          practice: [...missed],
        }).then((reply) => {
          setBusy(false);
          if (reply.ok) setRound(reply.round);
        });
      }}
    >
      {t('gamePlay.practiseMissed', { count: missed.length })}
    </button>
  );
}

function Standing({ view, locale }: { readonly view: LiveView; readonly locale: Locale }) {
  const t = createTranslator(locale);
  if (view.you === null) return null;
  const team = view.you.team;
  const teamRank = view.teams.find((row) => row.team === team)?.rank;
  return (
    <>
      <p className="live-standing">
        {t('play.rank', { rank: view.you.rank, points: view.you.score })}
        {view.you.streak > 1 ? ` ${t('play.streak', { count: view.you.streak })}` : ''}
      </p>
      {teamRank === undefined ? null : (
        <p className="live-standing">{t('play.teamRank', { rank: teamRank })}</p>
      )}
    </>
  );
}

/** Which team the student is on, in its colour; nothing when everyone plays for themselves. */
function YourTeam({ view, locale }: { readonly view: LiveView; readonly locale: Locale }) {
  const team = view.you?.team ?? null;
  const colour = colourOf(team);
  if (colour === undefined) return null;
  return (
    <p className={`team-banner team-${colour}`}>
      {createTranslator(locale)('play.yourTeam', { team: teamName(team, locale) })}
    </p>
  );
}

type LiveAnswer = { choice: number } | { text: string } | { value: number };

interface InputProps {
  readonly locale: Locale;
  readonly question: LiveQuestion;
  readonly onAnswer: (answer: LiveAnswer) => void;
}

function TapInput(props: InputProps) {
  return (
    <AnswerOptions
      locale={props.locale}
      question={props.question}
      onChoose={(choice) => {
        props.onAnswer({ choice });
      }}
    />
  );
}

/** How each style of question is answered: tiles to tap, a box to type in, or a slider. */
const inputs: Readonly<Record<LiveStyle, (props: InputProps) => ReactNode>> = {
  choices: TapInput,
  true_false: TapInput,
  poll: TapInput,
  typed: (props) => (
    <TypedAnswerForm
      locale={props.locale}
      onSend={(text) => {
        props.onAnswer({ text });
      }}
    />
  ),
  slider: (props) =>
    props.question.slider === null ? null : (
      <SliderAnswerForm
        locale={props.locale}
        {...props.question.slider}
        onSend={(value) => {
          props.onAnswer({ value });
        }}
      />
    ),
};

function LiveAnswerInput(props: InputProps) {
  const Input = inputs[props.question.style];
  return <Input {...props} />;
}

/** How the student's answer went: right, wrong, missed, or thanks for a poll vote. */
function RevealMessage({ view, locale }: { readonly view: LiveView; readonly locale: Locale }) {
  const t = createTranslator(locale);
  const last = view.you?.lastAnswer ?? null;
  if (last?.scored === false)
    return (
      <p role="status" className="notice">
        {t('play.voted')}
      </p>
    );
  return (
    <p role="status" className={last?.correct ? 'notice' : 'alert'}>
      {last === null
        ? t('play.missed')
        : last.correct
          ? t('play.correct', { points: last.points })
          : t('play.wrong')}
    </p>
  );
}

/** The time left as a bar that runs down; the seconds are written beside it. */
function TimeBar(props: { readonly seconds: number; readonly total: number }) {
  const left = props.total === 0 ? 0 : Math.min(1, props.seconds / props.total);
  return (
    <div className="live-time" aria-hidden="true">
      <span style={{ transform: `scaleX(${String(left)})` }} />
    </div>
  );
}

/** The question on screen: the time left, the question, then how to answer it. */
function QuestionTurn(props: {
  readonly locale: Locale;
  readonly ticket: string;
  readonly view: LiveView;
  readonly question: LiveQuestion;
  readonly seconds: number;
  readonly onAnswer: (answer: LiveAnswer) => void;
}) {
  const t = createTranslator(props.locale);
  const turn = useId();
  const { view, question } = props;
  const tools = view.you?.tools ?? null;
  const parts = liveReadParts(question, { true: t('gamePlay.true'), false: t('gamePlay.false') });
  const answering = view.you?.answeredCurrent !== true;
  return (
    <>
      <section id={turn} className="live-turn">
        <div className="live-turn-status">
          <span className="chip">
            {t('live.questionOf', { n: view.current + 1, total: view.questionCount })}
          </span>
          <span className="live-seconds">{t('live.timeLeft', { seconds: props.seconds })}</span>
        </div>
        <TimeBar seconds={props.seconds} total={view.questionSeconds} />
        {tools?.extraTime === true && answering ? (
          <p className="live-calm">{t('play.takeYourTime')}</p>
        ) : null}
        <h2 className="live-question" data-read-part={questionPart}>
          <BoldText text={question.prompt} />
        </h2>
        <LivePicture picture={question.picture} ticket={props.ticket} />
        {tools?.readAloud === true && answering ? (
          <p>
            <ReadAloud
              locale={props.locale}
              language={view.language}
              text={question.prompt}
              parts={parts}
              scopeId={turn}
            />
          </p>
        ) : null}
        {answering ? (
          <LiveAnswerInput locale={props.locale} question={question} onAnswer={props.onAnswer} />
        ) : (
          <p role="status" className="notice live-sent">
            {t('play.answered')}
          </p>
        )}
      </section>
      <PlayerMathTools locale={props.locale} tools={tools} />
    </>
  );
}

/**
 * The student's page. In a school with 2.0, with the reading tools their teacher's supports start
 * them with; what the student changes lasts for this game only.
 */
function PlayerPage(props: {
  readonly locale: Locale;
  readonly you: LiveView['you'];
  readonly readingTools: boolean;
  readonly children: ReactNode;
}) {
  const tools = props.you?.tools ?? null;
  // Where the page starts is fixed when it opens: every answer sends a new view.
  const [start] = useState(() => (tools === null ? null : choicesFrom(tools.display)));
  const page = <main className="student-page">{props.children}</main>;
  if (!props.readingTools || start === null || props.you === null) return page;
  return (
    <ReadingTools locale={props.locale} start={start} onlyFor={props.you.playerId}>
      {page}
    </ReadingTools>
  );
}

/** A student's device during a session: answer buttons, then how it went. */
export function PlayerScreen(props: {
  readonly locale: Locale;
  readonly realtimeUrl: string;
  readonly ticket: string;
  /** False where the page around it already has the student's reading tools. */
  readonly readingTools?: boolean;
  /** Shown first on the page, e.g. the way back to the student's own page. */
  readonly before?: ReactNode;
}) {
  const t = createTranslator(props.locale);
  const { view, receivedAt, state, send } = useLiveSocket(props.realtimeUrl, props.ticket);
  const seconds = useCountdown(view, receivedAt);
  if (view === null) {
    return (
      <main className="student-page">
        <p role="status">{t(state === 'closed' ? 'live.reconnecting' : 'live.connecting')}</p>
      </main>
    );
  }
  const name = view.you?.firstName ?? '';
  const tools = view.you?.tools ?? null;

  return (
    <PlayerPage locale={props.locale} you={view.you} readingTools={props.readingTools ?? true}>
      {props.before}
      <div className="stack live-player">
        {state === 'closed' ? <p className="alert">{t('live.reconnecting')}</p> : null}
        <h1>{view.title}</h1>
        <YourTeam view={view} locale={props.locale} />

        {view.kind === 'self_paced' && view.status === 'open' ? (
          <SelfPaced
            locale={props.locale}
            ticket={props.ticket}
            tools={tools}
            onFinished={() => {
              send({ type: 'refresh' });
            }}
          />
        ) : null}

        {view.status === 'lobby' ? <p role="status">{t('play.waiting', { name })}</p> : null}

        {view.status === 'question' && view.question ? (
          <QuestionTurn
            key={view.current}
            locale={props.locale}
            ticket={props.ticket}
            view={view}
            question={view.question}
            seconds={seconds}
            onAnswer={(answer) => {
              send({ type: 'answer', question: view.current, ...answer });
            }}
          />
        ) : null}

        {view.status === 'reveal' ? (
          <>
            <RevealMessage view={view} locale={props.locale} />
            <RevealExplanation
              locale={props.locale}
              explanation={view.reveal?.explanation ?? null}
            />
            <Standing view={view} locale={props.locale} />
          </>
        ) : null}

        {view.status === 'ended' ? (
          <>
            <p role="status" className="game-result">
              {t('play.ended')}
            </p>
            {view.kind === 'live' ? <Standing view={view} locale={props.locale} /> : null}
            <LivePractice
              locale={props.locale}
              ticket={props.ticket}
              missed={view.you?.missed ?? null}
              tools={tools}
            />
          </>
        ) : null}
      </div>
    </PlayerPage>
  );
}
