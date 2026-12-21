'use client';

import { useActionState } from 'react';
import { studyHelperLimits, type StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  askStudyHelperAction,
  saveHelperSettingsAction,
  switchStudentHelperAction,
  type HelperFormState,
} from '../app/_lib/study-helper-actions.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Hidden, TextArea } from './form-fields.tsx';
import { prefill } from '../server/form-values.ts';

const initial: HelperFormState = {};

/** A topic's name in the list: its code, then as much of its description as fits. */
const topicName = (topic: StandardInfo): string =>
  topic.description === null
    ? topic.code
    : `${topic.code}: ${topic.description.length > 90 ? `${topic.description.slice(0, 89)}…` : topic.description}`;

/** The student's question: a topic from their class and what they want to ask. */
export function AskHelperForm(props: {
  readonly locale: Locale;
  readonly token: string;
  readonly topics: readonly StandardInfo[];
  readonly topic: string;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(askStudyHelperAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="card stack helper-ask"
      aria-label={t('skills.helperQuestion')}
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale, token: props.token }} />
      <FormAlert message={state.errors?.form} />
      <div className="field">
        <label htmlFor="helper-topic">{t('skills.helperTopic')}</label>
        <select
          id="helper-topic"
          name="standard"
          defaultValue={sent.text('standard', props.topic) ?? props.topic}
        >
          {props.topics.map((topic) => (
            <option key={topic.code} value={topic.code}>
              {topicName(topic)}
            </option>
          ))}
        </select>
      </div>
      <TextArea
        id="helper-message"
        name="message"
        label={t('skills.helperQuestion')}
        defaultValue={sent.text('message')}
        error={state.errors?.message}
        rows={3}
      />
      <div className="helper-send">
        <Submit label={t('skills.helperAsk')} />
      </div>
    </form>
  );
}

/** The class's switch and daily limit. */
export function HelperSettingsForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly enabled: boolean;
  readonly dailyLimit: number;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveHelperSettingsAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const general = Object.entries(errors).find(([field]) => field !== 'dailyLimit')?.[1];
  return (
    <form
      action={action}
      className="card stack helper-settings"
      aria-label={t('skills.helperSettings')}
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale, classId: props.classId }} />
      <h2>{t('skills.helperSettings')}</h2>
      <FormAlert message={general} />
      <label className="checkbox helper-switch">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={sent.checked('enabled', props.enabled)}
        />{' '}
        {t('skills.helperEnable')}
      </label>
      <Field
        id="helper-daily-limit"
        name="dailyLimit"
        type="number"
        min={studyHelperLimits.dailyLimit.min}
        max={studyHelperLimits.dailyLimit.max}
        label={t('skills.helperDailyLimit')}
        hint={t('skills.helperDailyLimitHint', { max: studyHelperLimits.dailyLimit.max })}
        defaultValue={sent.text('dailyLimit', String(props.dailyLimit))}
        error={errors.dailyLimit}
      />
      <p className="hint">{t('skills.helperSupportsNote')}</p>
      <div>
        <Submit label={t('skills.helperSave')} />
      </div>
    </form>
  );
}

/** Turns the helper off (or back on) for one student. */
export function StudentHelperSwitch(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  readonly name: string;
  readonly on: boolean;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(switchStudentHelperAction, initial);
  return (
    <form action={action} className="helper-student-switch">
      <Hidden
        values={{
          locale: props.locale,
          classId: props.classId,
          studentId: props.studentId,
          on: props.on ? 'false' : 'true',
        }}
      />
      <FormAlert message={Object.values(state.errors ?? {})[0]} />
      <button type="submit" className="button secondary small">
        {props.on
          ? t('skills.helperTurnOff', { name: props.name })
          : t('skills.helperTurnOn', { name: props.name })}
      </button>
    </form>
  );
}
