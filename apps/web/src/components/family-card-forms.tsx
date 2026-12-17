'use client';

import { useActionState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { familyCardLimits, type FamilyCard, type Language } from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { draftFamilyCardAction, familyCardAction } from '../app/_lib/family-card-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { stepRows, type FamilyCardIntent } from '../server/family-card-form.ts';
import { prefill, type Prefill, type SubmittedValues } from '../server/form-values.ts';
import { ContentLanguage } from './content-language.tsx';
import { Hidden, TextArea } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: LiveFormState = {};

interface CardRef {
  readonly locale: Locale;
  readonly classId: string;
  readonly standard: string;
}

const refValues = (ref: CardRef) => ({
  locale: ref.locale,
  classId: ref.classId,
  standard: ref.standard,
});

/** TeacherHubPro 2.0: asks the AI for a family card on one standard (or a new draft of it). */
export function DraftFamilyCardForm(props: CardRef & { readonly label: string }) {
  const [state, action] = useActionState(draftFamilyCardAction, initial);
  return (
    <form action={action} className="family-card-draft" noValidate aria-label={props.label}>
      <Hidden values={refValues(props)} />
      <FormAlert message={state.errors?.form} />
      <Submit label={props.label} />
    </form>
  );
}

/** A submit button that says what the form should do after saving. */
function IntentButton(props: {
  readonly intent: FamilyCardIntent;
  readonly label: string;
  readonly tone?: 'secondary';
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={props.intent}
      className={props.tone === undefined ? 'button' : `button ${props.tone}`}
      disabled={pending}
    >
      {props.label}
    </button>
  );
}

/** The step boxes of a card, or of one translation of it. */
function StepFields(props: {
  readonly steps: readonly string[];
  readonly sent: SubmittedValues | undefined;
  readonly name: string;
  readonly idPrefix: string;
  readonly label: (number: number) => string;
}) {
  return (
    <>
      {stepRows(props.steps, props.sent, props.name).map((step, index) => (
        <div key={index} className="activity-row family-step-row">
          <span className="activity-number" aria-hidden="true">
            {index + 1}
          </span>
          <Field
            id={`${props.idPrefix}-${String(index)}`}
            name={props.name}
            label={props.label(index + 1)}
            defaultValue={step}
          />
        </div>
      ))}
    </>
  );
}

/** The class's other family languages, the translate button, and each draft to check. */
function Translations(props: {
  readonly locale: Locale;
  readonly card: FamilyCard;
  readonly languages: readonly Language[];
  readonly sent: Prefill;
  readonly values: SubmittedValues | undefined;
  readonly refresher: ReactNode;
}) {
  const { locale, card, languages, sent } = props;
  const t = createTranslator(locale);
  const name = (language: Language) => localeInfo[language].nativeName;
  const translations = card.translations;
  return (
    <section
      className="stack card family-translations"
      aria-labelledby="family-translations-heading"
    >
      <h2 id="family-translations-heading">{t('skills.familyCardTranslations')}</h2>
      {languages.length === 0 ? (
        <p className="hint">{t('skills.familyCardNoLanguages')}</p>
      ) : (
        <p className="hint">
          {t('skills.familyCardLanguages', { languages: languages.map(name).join(', ') })}
        </p>
      )}
      {translations?.status === 'running' ? (
        <>
          <p role="status" className="notice">
            {t('skills.familyCardTranslating')}
          </p>
          {props.refresher}
        </>
      ) : languages.length === 0 ? null : (
        <p>
          <IntentButton
            intent="translate"
            label={t('skills.familyCardTranslate')}
            tone="secondary"
          />
        </p>
      )}
      {translations?.status === 'failed' ? (
        <p role="alert" className="alert">
          {t('skills.familyCardTranslateFailed')}
        </p>
      ) : null}
      {translations?.status === 'ready'
        ? translations.items.map((item) => {
            const field = `translation.${item.language}`;
            const id = `family-translation-${item.language}`;
            const language = name(item.language);
            return (
              <section key={item.language} className="stack" aria-labelledby={`${id}-heading`}>
                <h3 id={`${id}-heading`}>{t('skills.familyCardTranslationIn', { language })}</h3>
                <input type="hidden" name="translationLanguage" value={item.language} />
                <ContentLanguage.Provider value={item.language}>
                  <Field
                    id={`${id}-title`}
                    name={`${field}.title`}
                    label={t('skills.familyCardTranslationTitle', { language })}
                    defaultValue={sent.text(`${field}.title`, item.title)}
                  />
                  <TextArea
                    id={`${id}-meaning`}
                    name={`${field}.meaning`}
                    label={t('skills.familyCardTranslationMeaning', { language })}
                    defaultValue={sent.text(`${field}.meaning`, item.meaning)}
                  />
                  <StepFields
                    steps={item.steps}
                    sent={props.values}
                    name={`${field}.step`}
                    idPrefix={`${id}-step`}
                    label={(number) => t('skills.familyCardTranslationStep', { number, language })}
                  />
                </ContentLanguage.Provider>
              </section>
            );
          })
        : null}
    </section>
  );
}

/**
 * The AI's family card as an editable form. Every button saves the teacher's words first, then
 * translates the card, shares it with families or stops sharing it; a refused form comes back
 * with what they sent and the problem under its field.
 */
export function FamilyCardForm(
  props: CardRef & {
    readonly card: FamilyCard;
    readonly languages: readonly Language[];
    /** Shown while the translations are being drafted. */
    readonly refresher: ReactNode;
  },
) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(familyCardAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const { card } = props;
  const shared = card.sharedAt !== null;
  return (
    <form
      key={sent.key}
      action={action}
      className="stack family-card-form"
      noValidate
      aria-label={t('skills.familyCardTitle')}
    >
      <Hidden values={refValues(props)} />
      <FormAlert
        message={errors?.form ?? errors?.languages ?? errors?.translations ?? errors?.language}
      />
      <section className="stack card">
        <ContentLanguage.Provider value={card.language}>
          <Field
            name="title"
            label={t('skills.familyCardFieldTitle')}
            defaultValue={sent.text('title', card.title)}
            error={errors?.title}
          />
          <TextArea
            id="meaning"
            name="meaning"
            rows={3}
            label={t('skills.familyCardFieldMeaning')}
            defaultValue={sent.text('meaning', card.meaning)}
            error={errors?.meaning}
          />
          <fieldset className="stack" aria-describedby="family-steps-hint">
            <legend>{t('skills.familyCardFieldSteps')}</legend>
            <p id="family-steps-hint" className="hint">
              {t('skills.familyCardFieldStepsHint')}
            </p>
            <StepFields
              steps={card.steps}
              sent={state.values}
              name="step"
              idPrefix="family-step"
              label={(number) => t('skills.familyCardStep', { number })}
            />
            {errors?.steps ? <p className="field-error">{errors.steps}</p> : null}
          </fieldset>
        </ContentLanguage.Provider>
        <Field
          name="minutes"
          type="number"
          min={familyCardLimits.minutes.min}
          max={familyCardLimits.minutes.max}
          label={t('skills.familyCardFieldMinutes')}
          defaultValue={sent.text('minutes', card.minutes)}
          error={errors?.minutes}
        />
      </section>
      <Translations
        locale={props.locale}
        card={card}
        languages={props.languages}
        sent={sent}
        values={state.values}
        refresher={props.refresher}
      />
      <div className="sticky-actions family-card-actions">
        <IntentButton intent="save" label={t('skills.familyCardSave')} tone="secondary" />
        {shared ? (
          <IntentButton intent="stop" label={t('skills.familyCardStop')} tone="secondary" />
        ) : (
          <IntentButton intent="share" label={t('skills.familyCardShare')} />
        )}
      </div>
    </form>
  );
}
