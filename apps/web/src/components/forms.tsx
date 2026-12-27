'use client';

import Link from 'next/link';
import { useContentLanguage } from './content-language.tsx';
import { useActionState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { planFormats } from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import {
  logInAction,
  signUpAction,
  updateProfileAction,
  updateSchoolAction,
  manageBillingAction,
  upgradeAction,
  type FormState,
} from '../app/_lib/actions.ts';
import { codeInput } from './code-input.ts';
import { ErrorText, Select } from './form-fields.tsx';
import { standardsListOptions } from './standards-list-select.tsx';
import { StateFinder } from './state-finder.tsx';
import { prefill } from '../server/form-values.ts';

interface FieldProps {
  readonly label: string;
  readonly name: string;
  /** Defaults to the name; needed when one page has the same field twice. */
  readonly id?: string;
  readonly error?: string | undefined;
  readonly type?: string;
  readonly defaultValue?: string | number | null | undefined;
  readonly hint?: string;
  readonly autoComplete?: string;
  readonly min?: number;
  readonly max?: number | string;
  readonly required?: boolean;
  /** For standards codes: the browser and the keyboard add, change and suggest nothing. */
  readonly code?: boolean;
}

export function Field(props: FieldProps) {
  const {
    label,
    name,
    error,
    type = 'text',
    defaultValue,
    hint,
    autoComplete,
    min,
    max,
    required,
  } = props;
  const id = props.id ?? name;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  // Only words are in a language; dates and numbers are not.
  const lang = useContentLanguage() ?? undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        lang={type === 'text' ? lang : undefined}
        defaultValue={defaultValue ?? undefined}
        min={min}
        max={max}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...(props.code === true ? codeInput : { autoComplete })}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Submit(props: { readonly label: string; readonly tone?: 'danger' }) {
  const { label, tone } = props;
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={tone === 'danger' ? 'button danger' : 'button'}
      disabled={pending}
    >
      {label}
    </button>
  );
}

export function FormAlert({ message }: { readonly message?: string | undefined }) {
  return message ? (
    <p role="alert" className="alert">
      {message}
    </p>
  ) : null;
}

const initial: FormState = {};

export function SignUpForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(signUpAction, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" noValidate key={sent.key}>
      <input type="hidden" name="locale" value={locale} />
      <FormAlert message={state.errors?.form} />
      <Field
        label={t('auth.name')}
        name="name"
        autoComplete="name"
        defaultValue={sent.text('name')}
        error={state.errors?.name}
        required
      />
      <Field
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={sent.text('email')}
        error={state.errors?.email}
        required
      />
      <Field
        label={t('auth.password')}
        name="password"
        type="password"
        autoComplete="new-password"
        hint={t('auth.passwordHint')}
        error={state.errors?.password}
        required
      />
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            id="adult"
            name="adult"
            defaultChecked={sent.checked('adult')}
            required
            aria-invalid={state.errors?.adult ? true : undefined}
            aria-describedby={state.errors?.adult ? 'adult-error' : undefined}
          />{' '}
          {t('auth.adultConfirm')}
        </label>
        <ErrorText id="adult" message={state.errors?.adult} />
      </div>
      <Submit label={t('auth.createAccount')} />
    </form>
  );
}

export function LogInForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(logInAction, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" noValidate key={sent.key}>
      <input type="hidden" name="locale" value={locale} />
      {state.suspended === true ? (
        <p role="alert" className="alert">
          {state.errors?.form} <Link href={`/${locale}/contact`}>{t('auth.contactUs')}</Link>
        </p>
      ) : (
        <FormAlert message={state.errors?.form} />
      )}
      <Field
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={sent.text('email')}
        error={state.errors?.email}
        required
      />
      <Field
        label={t('auth.password')}
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.errors?.password}
        required
      />
      <Submit label={t('auth.logIn')} />
    </form>
  );
}

export function Saved({ state, label }: { readonly state: FormState; readonly label: string }) {
  return state.saved ? (
    <p role="status" className="notice">
      {label}
    </p>
  ) : null;
}

export function ProfileForm(props: {
  readonly locale: Locale;
  readonly name: string;
  readonly language: Locale;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(updateProfileAction, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" noValidate key={sent.key}>
      <input type="hidden" name="locale" value={props.locale} />
      <FormAlert message={state.errors?.form} />
      <Field
        label={t('settings.name')}
        name="name"
        id="profile-name"
        defaultValue={sent.text('name', props.name)}
        error={state.errors?.name}
        required
      />
      <div className="field">
        <label htmlFor="language">{t('settings.language')}</label>
        <select id="language" name="language" defaultValue={sent.text('language', props.language)}>
          {locales.map((code) => (
            <option key={code} value={code}>
              {localeInfo[code].nativeName}
            </option>
          ))}
        </select>
      </div>
      <Saved state={state} label={t('settings.saved')} />
      <Submit label={t('settings.save')} />
    </form>
  );
}

export interface SchoolFields {
  readonly name: string;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly planFormat: string;
  readonly standardsList: string;
  /** The school's own list, once added. */
  readonly ownListName: string | null;
}

export function SchoolForm({
  locale,
  school,
}: {
  readonly locale: Locale;
  readonly school: SchoolFields;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(updateSchoolAction, initial);
  const sent = prefill(state.values);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="stack" noValidate key={sent.key}>
      <input type="hidden" name="locale" value={locale} />
      <FormAlert message={state.errors?.form} />
      <div className="school-details">
        <Field
          label={t('settings.schoolName')}
          name="name"
          id="school-name"
          defaultValue={sent.text('name', school.name)}
          error={state.errors?.name}
          required
        />
        <Field
          label={t('settings.address')}
          name="address"
          id="school-address"
          defaultValue={sent.text('address', school.address)}
          error={state.errors?.address}
        />
        <Field
          label={t('settings.phone')}
          name="phone"
          id="school-phone"
          type="tel"
          defaultValue={sent.text('phone', school.phone)}
          error={state.errors?.phone}
        />
        <Field
          label={t('settings.schoolEmail')}
          name="email"
          id="school-email"
          type="email"
          defaultValue={sent.text('email', school.email)}
          error={state.errors?.email}
        />
        <div className="stack">
          <Select
            id="school-plan-format"
            name="planFormat"
            label={t('settings.planFormat')}
            options={planFormats.map((format) => ({
              id: format,
              name: t(`settings.planFormat_${format}`),
            }))}
            defaultValue={sent.text('planFormat', school.planFormat)}
            error={state.errors?.planFormat}
          />
          <p className="muted small">{t('settings.planFormatHint')}</p>
        </div>
        <div className="stack">
          <Select
            id="school-standards-list"
            name="standardsList"
            label={t('settings.standardsList')}
            hint={t('settings.standardsListHint')}
            options={standardsListOptions(locale, school.ownListName)}
            defaultValue={sent.text('standardsList', school.standardsList)}
            error={state.errors?.standardsList}
          />
          <p className="small">
            <a href={`/${locale}/app/standards/own`}>
              {t(school.ownListName === null ? 'ownStandards.add' : 'ownStandards.allLists')}
            </a>
          </p>
        </div>
      </div>
      <StateFinder
        locale={locale}
        main={school.standardsList}
        hasOwn={school.ownListName !== null}
        // One press chooses the list above and saves it, with the rest of the form.
        onUse={(chosen) => {
          const select = form.current?.elements.namedItem('standardsList');
          if (select instanceof HTMLSelectElement) select.value = chosen;
          form.current?.requestSubmit();
        }}
      />
      <Saved state={state} label={t('settings.saved')} />
      <Submit label={t('settings.save')} />
    </form>
  );
}

/** The "Manage billing" button: opens the payment provider's billing page. */
export function ManageBillingForm(props: { readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(manageBillingAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('billing.manage')}>
      <input type="hidden" name="locale" value={props.locale} />
      <FormAlert message={state.errors?.form} />
      <p className="muted">{t('billing.manageHint')}</p>
      <Submit label={t('billing.manage')} />
    </form>
  );
}

export function UpgradeForm(props: {
  readonly locale: Locale;
  readonly planId: string;
  readonly planName: string;
  /** For School and District plans: the fewest teachers that can be bought. */
  readonly minimumSeats: number | null;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(upgradeAction, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" noValidate aria-label={props.planName} key={sent.key}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="plan" value={props.planId} />
      <FormAlert message={state.errors?.form} />
      {props.minimumSeats === null ? null : (
        <Field
          label={t('billing.teachers')}
          name="quantity"
          id={`quantity-${props.planId}`}
          type="number"
          min={props.minimumSeats}
          defaultValue={sent.text('quantity', props.minimumSeats)}
          error={state.errors?.quantity}
        />
      )}
      <Submit label={t('billing.choose', { plan: props.planName })} />
    </form>
  );
}
