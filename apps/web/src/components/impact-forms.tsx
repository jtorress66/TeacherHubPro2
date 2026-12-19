'use client';

import { useActionState, useId } from 'react';
import type { ImpactInput } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  publishImpactAction,
  setImpactSummaryAction,
  setImpactTotalsAction,
  shareImpactAction,
  type ImpactFormState,
} from '../app/_lib/impact-actions.ts';
import { prefill } from '../server/form-values.ts';
import { CopyLink } from './assignment-tools.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Checks, Hidden, TextArea } from './form-fields.tsx';

const initial: ImpactFormState = {};

/** A one-click action (turn the link off, delete): a button that shows why it was refused. */
export function ImpactButton(props: {
  readonly action: (state: ImpactFormState, data: FormData) => Promise<ImpactFormState>;
  readonly values: Readonly<Record<string, string>>;
  readonly label: string;
  readonly tone?: 'danger';
}) {
  const [state, action] = useActionState(props.action, initial);
  const error = Object.values(state.errors ?? {})[0];
  return (
    <form action={action} className="growth-button">
      <Hidden values={props.values} />
      <Submit label={props.label} {...(props.tone === undefined ? {} : { tone: props.tone })} />
      <FormAlert message={error} />
    </form>
  );
}

/**
 * The report's title, period and classes (none ticked means all). Sent as a link, so the page
 * shows a preview measured now; nothing is saved until the school publishes it.
 */
export function ChooseImpactForm(props: {
  readonly locale: Locale;
  readonly action: string;
  readonly classes: readonly { readonly id: string; readonly name: string }[];
  readonly chosen: ImpactInput | null;
  readonly errors: Readonly<Record<string, string>>;
}) {
  const { locale, chosen, errors } = props;
  const t = createTranslator(locale);
  const className = new Map(props.classes.map((c) => [c.id, c.name]));
  const own = ['title', 'from', 'to', 'classIds'];
  const general = Object.entries(errors).find(([field]) => !own.includes(field))?.[1];
  return (
    <form
      action={props.action}
      method="get"
      className="card stack impact-form"
      aria-labelledby="impact-make-heading"
      noValidate
    >
      <h2 id="impact-make-heading">{t('skills.impactMakeTitle')}</h2>
      <FormAlert message={general} />
      <Field
        id="impact-title"
        name="title"
        label={t('skills.impactTitle')}
        hint={t('skills.impactTitleHint')}
        defaultValue={chosen?.title ?? ''}
        error={errors.title}
      />
      <div className="pilot-dates">
        <Field
          id="impact-from"
          name="from"
          type="date"
          label={t('skills.impactFrom')}
          defaultValue={chosen?.from ?? ''}
          error={errors.from}
        />
        <Field
          id="impact-to"
          name="to"
          type="date"
          label={t('skills.impactTo')}
          hint={t('skills.impactToHint')}
          defaultValue={chosen?.to ?? ''}
          error={errors.to}
        />
      </div>
      {props.classes.length === 0 ? null : (
        <div className="stack pilot-classes">
          <Checks
            legend={t('skills.pilotClassesTitle')}
            name="classIds"
            values={props.classes.map((c) => c.id)}
            chosen={chosen?.classIds ?? []}
            label={(id) => className.get(id) ?? id}
            error={errors.classIds}
            chips
          />
          <p className="hint">{t('skills.pilotClassesHint')}</p>
        </div>
      )}
      <div>
        <Submit label={t('skills.impactPreviewButton')} />
      </div>
    </form>
  );
}

/** Publishes the previewed report: measured again now, then frozen and sealed. */
export function PublishImpactForm(props: { readonly locale: Locale; readonly input: ImpactInput }) {
  const { locale, input } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(publishImpactAction, initial);
  const error = Object.values(state.errors ?? {})[0];
  return (
    <form action={action} className="stack impact-publish">
      <Hidden values={{ locale, title: input.title, from: input.from, to: input.to }} />
      {input.classIds.map((id) => (
        <input key={id} type="hidden" name="classIds" value={id} />
      ))}
      <FormAlert message={error} />
      <p className="hint">{t('skills.impactPublishHint')}</p>
      <div>
        <Submit label={t('skills.impactPublish')} />
      </div>
    </form>
  );
}

/** The school's own summary, shown as theirs and never sealed. */
export function ImpactSummaryForm(props: {
  readonly locale: Locale;
  readonly reportId: string;
  readonly summary: string | null;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(setImpactSummaryAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  return (
    <form action={action} className="stack" key={sent.key} noValidate>
      <Hidden values={{ locale, reportId: props.reportId }} />
      <TextArea
        id="impact-summary-text"
        name="summary"
        label={t('skills.impactSummaryLabel')}
        hint={t('skills.impactSummaryHint')}
        defaultValue={sent.text('summary', props.summary)}
        error={errors.summary}
      />
      <div>
        <Submit label={t('skills.impactSummarySave')} />
      </div>
    </form>
  );
}

/** Whether TeacherHubPro may count the report in its overall totals, without the school's name. */
export function ImpactTotalsForm(props: {
  readonly locale: Locale;
  readonly reportId: string;
  readonly inTotals: boolean;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(setImpactTotalsAction, initial);
  const id = useId();
  const error = Object.values(state.errors ?? {})[0];
  return (
    <form action={action} className="stack">
      <Hidden values={{ locale, reportId: props.reportId }} />
      <label className="checkbox" htmlFor={`impact-totals-${id}`}>
        <input
          id={`impact-totals-${id}`}
          type="checkbox"
          name="inTotals"
          value="yes"
          defaultChecked={props.inTotals}
        />{' '}
        <span>{t('skills.impactTotalsLabel')}</span>
      </label>
      <p className="hint">{t('skills.impactTotalsHint')}</p>
      <FormAlert message={error} />
      <div>
        <Submit label={t('skills.impactTotalsSave')} />
      </div>
    </form>
  );
}

/** Makes a new share link (replacing any earlier one) and shows it once. */
export function ShareImpactForm(props: {
  readonly locale: Locale;
  readonly reportId: string;
  readonly shared: boolean;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(shareImpactAction, initial);
  const error = Object.values(state.errors ?? {})[0];
  return (
    <div className="stack">
      {state.url === undefined ? null : (
        <div className="stack impact-new-link" data-testid="impact-new-link">
          <p>{t('skills.impactShareNew')}</p>
          <input
            className="impact-link"
            readOnly
            value={state.url}
            aria-label={t('skills.impactShareTitle')}
            data-testid="impact-share-url"
          />
          <div>
            <CopyLink locale={locale} url={state.url} />
          </div>
        </div>
      )}
      <form action={action} className="growth-button">
        <Hidden values={{ locale, reportId: props.reportId }} />
        <Submit
          label={
            props.shared || state.url !== undefined
              ? t('skills.impactShareReplace')
              : t('skills.impactShareCreate')
          }
        />
        <FormAlert message={error} />
      </form>
    </div>
  );
}
