'use client';

import { useActionState } from 'react';
import { weekdays, type BlogPlan, type Language } from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import {
  requestBlogFillAction,
  saveBlogPlanAction,
  scheduleBlogPostAction,
  type BlogFormState,
} from '../app/_lib/blog-actions.ts';
import { ErrorText, Select } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';

const initial: BlogFormState = {};

/** The content plan: the assistant on or off, publishing days and time, languages. */
export function BlogPlanForm(props: {
  readonly locale: Locale;
  readonly plan: BlogPlan;
  /** The hours of the day as clock times, in the page's language. */
  readonly hours: readonly string[];
  /** What one automatic post may cost, in dollars. */
  readonly cost: string;
}) {
  const { locale, plan } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveBlogPlanAction, initial);
  const errors = state.errors;
  return (
    <form action={action} className="stack" aria-label={t('blog.plan.title')}>
      <input type="hidden" name="locale" value={locale} />
      <label className="checkbox">
        <input type="checkbox" name="enabled" defaultChecked={plan.enabled} />
        {t('blog.plan.enabled')}
      </label>
      <fieldset className="days">
        <legend>{t('blog.plan.days')}</legend>
        {weekdays.map((day) => (
          <label key={day} className="checkbox">
            <input
              type="checkbox"
              name="days"
              value={day}
              defaultChecked={plan.days.includes(day)}
            />
            {t(`weekdays.${day}`)}
          </label>
        ))}
      </fieldset>
      <p className="hint">{t('blog.plan.daysHint')}</p>
      <ErrorText id="plan-days" message={errors?.days} />
      <fieldset className="days">
        <legend>{t('blog.plan.resourceDays')}</legend>
        {weekdays.map((day) => (
          <label key={day} className="checkbox">
            <input
              type="checkbox"
              name="resourceDays"
              value={day}
              defaultChecked={plan.resourceDays.includes(day)}
            />
            {t(`weekdays.${day}`)}
          </label>
        ))}
      </fieldset>
      <p className="hint">{t('blog.plan.resourceDaysHint')}</p>
      <ErrorText id="plan-resource-days" message={errors?.resourceDays} />
      <Select
        id="plan-hour"
        name="hour"
        label={t('blog.plan.hour')}
        options={props.hours.map((name, hour) => ({ id: String(hour), name }))}
        defaultValue={String(plan.hour)}
        error={errors?.hour}
      />
      <Select
        id="plan-language"
        name="language"
        label={t('blog.plan.language')}
        options={locales.map((l) => ({ id: l, name: localeInfo[l].nativeName }))}
        defaultValue={plan.language}
        error={errors?.language}
      />
      <fieldset className="stack">
        <legend>{t('blog.plan.translateTo')}</legend>
        {locales.map((language) => (
          <label key={language} className="checkbox">
            <input
              type="checkbox"
              name="translateTo"
              value={language}
              defaultChecked={plan.translateTo.includes(language)}
            />
            {localeInfo[language].nativeName}
          </label>
        ))}
      </fieldset>
      <p className="hint">{t('blog.plan.cost', { cost: props.cost })}</p>
      <div className="button-row">
        <Submit label={t('blog.plan.save')} />
      </div>
      {state.notice === 'planSaved' ? (
        <p role="status" className="notice">
          {t('blog.plan.saved')}
        </p>
      ) : null}
    </form>
  );
}

/** "Write drafts now": the assistant fills the week within a minute. */
export function FillNowForm(props: { readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(requestBlogFillAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.plan.fillNow')}>
      <input type="hidden" name="locale" value={props.locale} />
      <FormAlert message={state.errors?.form} />
      <div className="button-row">
        <Submit label={t('blog.plan.fillNow')} />
      </div>
      {state.notice === 'fillRequested' ? (
        <p role="status" className="notice">
          {t('blog.plan.fillRequested')}
        </p>
      ) : null}
    </form>
  );
}

/**
 * "Approve and schedule" the post into the plan's next free slot, or, once scheduled, when it
 * goes out and "Unschedule".
 */
export function BlogScheduleForm(props: {
  readonly locale: Locale;
  readonly postId: string;
  readonly language: Language;
  /** When it goes out, as people read it; null when not scheduled. */
  readonly scheduledFor: string | null;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(scheduleBlogPostAction, initial);
  const scheduled = props.scheduledFor !== null;
  return (
    <form action={action} className="stack" aria-label={t('blog.plan.approve')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <input type="hidden" name="language" value={props.language} />
      <input type="hidden" name="intent" value={scheduled ? 'unschedule' : 'schedule'} />
      {props.scheduledFor === null ? (
        <p className="hint">{t('blog.plan.approveHint')}</p>
      ) : (
        <p role="status" className="notice">
          {t('blog.plan.scheduledFor', { when: props.scheduledFor })}
        </p>
      )}
      <div className="button-row">
        <Submit label={scheduled ? t('blog.plan.unschedule') : t('blog.plan.approve')} />
      </div>
      <FormAlert message={state.errors?.form} />
      {state.notice === 'unscheduled' && !scheduled ? (
        <p role="status" className="notice">
          {t('blog.plan.unscheduled')}
        </p>
      ) : null}
    </form>
  );
}
