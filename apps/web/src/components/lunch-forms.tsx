'use client';

import { useActionState } from 'react';
import type { LunchDay } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  saveLunchWeekAction,
  uploadLunchPdfAction,
  type LunchFormState,
} from '../app/_lib/lunch-actions.ts';
import { prefill } from '../server/form-values.ts';
import { ErrorText, Hidden } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';

const initial: LunchFormState = {};

/** Monday to Friday's menus and allergy notes, saved together. */
export function LunchWeekForm({
  locale,
  monday,
  dates,
  dayNames,
  days,
}: {
  readonly locale: Locale;
  readonly monday: string;
  /** Monday to Friday. */
  readonly dates: readonly string[];
  /** Each day's name and date, as the person reads them. */
  readonly dayNames: readonly string[];
  readonly days: readonly LunchDay[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveLunchWeekAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const saved = (date: string) => days.find((day) => day.date === date);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('lunchMenu.save')}
      key={`${monday}-${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, monday }} />
      <FormAlert message={errors?.form ?? errors?.week} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('lunchMenu.saved')}
        </p>
      ) : null}
      {dates.map((date, index) => {
        const n = String(index);
        const lunch = saved(date);
        return (
          <fieldset key={date} className="lunch-day" data-testid="lunch-day">
            <legend>{dayNames[index]}</legend>
            <input type="hidden" name={`date-${n}`} value={date} />
            <div className="field-row">
              <div className="field">
                <label htmlFor={`menu-${n}`}>{t('lunchMenu.menu')}</label>
                <textarea
                  id={`menu-${n}`}
                  name={`menu-${n}`}
                  rows={2}
                  defaultValue={sent.text(`menu-${n}`, lunch?.menu ?? '')}
                  aria-invalid={errors?.[`menu-${n}`] ? true : undefined}
                  aria-describedby={errors?.[`menu-${n}`] ? `menu-${n}-error` : undefined}
                />
                <ErrorText id={`menu-${n}`} message={errors?.[`menu-${n}`]} />
              </div>
              <div className="field">
                <label htmlFor={`allergyNotes-${n}`}>{t('lunchMenu.allergyNotes')}</label>
                <input
                  id={`allergyNotes-${n}`}
                  name={`allergyNotes-${n}`}
                  defaultValue={sent.text(`allergyNotes-${n}`, lunch?.allergyNotes ?? '')}
                  aria-invalid={errors?.[`allergyNotes-${n}`] ? true : undefined}
                  aria-describedby={
                    errors?.[`allergyNotes-${n}`] ? `allergyNotes-${n}-error` : 'lunch-allergy-hint'
                  }
                />
                <ErrorText id={`allergyNotes-${n}`} message={errors?.[`allergyNotes-${n}`]} />
              </div>
            </div>
          </fieldset>
        );
      })}
      <p id="lunch-allergy-hint" className="hint">
        {t('lunchMenu.allergyHint')}
      </p>
      <div>
        <Submit label={t('lunchMenu.save')} />
      </div>
    </form>
  );
}

/** Uploads the school's menu PDF. */
export function LunchPdfForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(uploadLunchPdfAction, initial);
  const errors = state.errors;
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('lunchMenu.pdfHeading')}
      key={String(state.version ?? 0)}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('lunchMenu.uploaded')}
        </p>
      ) : null}
      <div className="field">
        <label htmlFor="lunch-pdf">{t('lunchMenu.pdfFile')}</label>
        <input
          id="lunch-pdf"
          name="file"
          type="file"
          accept=".pdf,application/pdf"
          aria-invalid={errors?.file ? true : undefined}
          aria-describedby={errors?.file ? 'lunch-pdf-error' : undefined}
        />
        <ErrorText id="lunch-pdf" message={errors?.file} />
      </div>
      <div>
        <Submit label={t('lunchMenu.upload')} />
      </div>
    </form>
  );
}
