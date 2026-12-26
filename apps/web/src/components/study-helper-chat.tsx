import type { StudyHelperTurn } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { Markdown } from './markdown.tsx';

/**
 * A study helper conversation, oldest first. The student sees their own words and the helper's;
 * the teacher also sees each reply's kind and when it was asked. A wellbeing concern never shows
 * AI words: the student reads the school's fixed message.
 */
export function HelperChat(props: {
  readonly locale: Locale;
  readonly turns: readonly StudyHelperTurn[];
  readonly audience: 'student' | 'teacher';
  readonly timeZone: string;
  readonly label: string;
  /** The student's name, on the teacher's page. */
  readonly studentName?: string;
}) {
  const { locale, turns, audience } = props;
  const t = createTranslator(locale);
  const time = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: props.timeZone,
  });
  const asker = audience === 'student' ? t('skills.helperYou') : (props.studentName ?? '');
  return (
    <ol className="helper-chat" aria-label={props.label}>
      {turns.map((turn) => (
        <li key={turn.id} className="helper-turn" data-testid="helper-turn">
          <div className="helper-bubble from-student">
            <p className="helper-who">
              {asker}
              {audience === 'teacher' ? (
                <span className="helper-meta">
                  {' · '}
                  <span className="standard-chip">{turn.standard}</span>{' '}
                  {t('skills.helperAsked', { date: time.format(turn.createdAt) })}
                </span>
              ) : null}
            </p>
            <p lang={turn.language}>{turn.message}</p>
          </div>
          <HelperReply locale={locale} turn={turn} audience={audience} />
        </li>
      ))}
    </ol>
  );
}

function HelperReply(props: {
  readonly locale: Locale;
  readonly turn: StudyHelperTurn;
  readonly audience: 'student' | 'teacher';
}) {
  const { turn, audience } = props;
  const t = createTranslator(props.locale);
  const who = <p className="helper-who">{t('skills.helperName')}</p>;
  if (turn.status === 'pending') {
    return (
      <div className="helper-bubble from-helper is-waiting" role="status">
        {who}
        <p>{audience === 'student' ? t('skills.helperThinking') : t('skills.helperWaiting')}</p>
      </div>
    );
  }
  if (turn.status === 'failed') {
    return (
      <p className="hint helper-failed">
        {audience === 'student' ? t('skills.helperFailedStudent') : t('skills.helperFailed')}
      </p>
    );
  }
  const kind =
    audience === 'teacher' && turn.kind !== null ? (
      <span className={`helper-kind kind-${turn.kind}`} data-testid="helper-kind">
        {t(`skills.helperKind_${turn.kind}`)}
      </span>
    ) : null;
  if (turn.kind === 'concern') {
    return (
      <div className="helper-bubble from-helper is-concern" data-testid="helper-concern">
        {who}
        {kind}
        <p>
          {audience === 'student'
            ? t('skills.helperConcernMessage')
            : t('skills.helperConcernShown')}
        </p>
      </div>
    );
  }
  return (
    <div className="helper-bubble from-helper" data-testid="helper-reply">
      {who}
      {kind}
      <div lang={turn.language}>
        <Markdown source={turn.reply} locale={props.locale} />
      </div>
    </div>
  );
}
