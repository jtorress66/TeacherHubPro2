'use client';

import {
  activityKinds,
  lettered,
  startActivity,
  type ActivityKind,
  type SlideActivity,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** Choices are edited one per line; blank lines are dropped when the slides are saved. */
const choiceLines = (text: string): string[] => text.split('\n');

/**
 * The slide editor's student activity: a kind (or none), the question, and for a poll or quick
 * check its choices and right answer.
 */
export function ActivityFields(props: {
  readonly locale: Locale;
  /** The slide's position, so the choices box starts again when another slide is chosen. */
  readonly slideIndex: number;
  readonly activity: SlideActivity | null;
  /** The language the slides are written in, when it differs from the page's. */
  readonly lang: string | undefined;
  readonly onChange: (activity: SlideActivity | null) => void;
}) {
  const t = createTranslator(props.locale);
  const { activity } = props;
  return (
    <fieldset className="stack slide-activity">
      <legend>{t('presentations.activity')}</legend>
      <p className="muted small">{t('presentations.activityHint')}</p>
      <div className="field">
        <label htmlFor="slide-activity-kind">{t('presentations.activityKind')}</label>
        <select
          id="slide-activity-kind"
          value={activity?.kind ?? 'none'}
          onChange={(event) => {
            const kind = activityKinds.find((k) => k === event.target.value) ?? 'none';
            props.onChange(startActivity(kind, activity));
          }}
        >
          <option value="none">{t('presentations.activity_none')}</option>
          {activityKinds.map((kind: ActivityKind) => (
            <option key={kind} value={kind}>
              {t(`presentations.activity_${kind}`)}
            </option>
          ))}
        </select>
      </div>
      {activity === null ? null : (
        <div className="field">
          <label htmlFor="slide-activity-prompt">{t('presentations.activityPrompt')}</label>
          <input
            id="slide-activity-prompt"
            lang={props.lang}
            value={activity.prompt}
            onChange={(event) => {
              props.onChange({ ...activity, prompt: event.target.value });
            }}
          />
        </div>
      )}
      {activity !== null && 'options' in activity ? (
        <div className="field">
          <label htmlFor="slide-activity-options">{t('presentations.activityOptions')}</label>
          <textarea
            id="slide-activity-options"
            lang={props.lang}
            rows={4}
            defaultValue={activity.options.join('\n')}
            key={`options-${String(props.slideIndex)}-${activity.kind}`}
            onChange={(event) => {
              props.onChange({ ...activity, options: choiceLines(event.target.value) });
            }}
          />
        </div>
      ) : null}
      {activity?.kind === 'quick_check' ? (
        <div className="field">
          <label htmlFor="slide-activity-answer">{t('presentations.activityAnswer')}</label>
          <select
            id="slide-activity-answer"
            value={activity.answer}
            onChange={(event) => {
              props.onChange({ ...activity, answer: Number(event.target.value) });
            }}
          >
            {lettered(activity.options.map((option) => option.trim())).map((label, index) => (
              <option key={index} value={index}>
                {label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </fieldset>
  );
}
