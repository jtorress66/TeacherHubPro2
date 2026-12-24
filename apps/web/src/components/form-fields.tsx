'use client';

// Small form controls shared by the app's feature forms.

import { useContentLanguage } from './content-language.tsx';

export interface Option {
  readonly id: string;
  readonly name: string;
}

export function Hidden({ values }: { readonly values: Readonly<Record<string, string>> }) {
  return (
    <>
      {Object.entries(values).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

export function ErrorText({
  id,
  message,
}: {
  readonly id: string;
  readonly message?: string | undefined;
}) {
  return message ? (
    <p id={`${id}-error`} className="field-error">
      {message}
    </p>
  ) : null;
}

export function TextArea(props: {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly defaultValue?: string | null | undefined;
  readonly error?: string | undefined;
  readonly hint?: string;
  readonly rows?: number;
}) {
  const { id, name, label, defaultValue, error, hint, rows = 3 } = props;
  const lang = useContentLanguage() ?? undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        lang={lang}
        defaultValue={defaultValue ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
      <ErrorText id={id} message={error} />
    </div>
  );
}

/** The "ESL support" switch: the AI then writes for English learners. */
export function EslSwitch(props: {
  readonly label: string;
  readonly help: string;
  readonly defaultChecked?: boolean;
}) {
  return (
    <div className="esl-switch">
      <label className="checkbox">
        <input
          type="checkbox"
          name="esl"
          aria-describedby="esl-help"
          defaultChecked={props.defaultChecked}
        />{' '}
        {props.label}
      </label>
      <p id="esl-help" className="hint">
        {props.help}
      </p>
    </div>
  );
}

export function Checks<T extends string | number>(props: {
  readonly legend: string;
  readonly name: string;
  readonly values: readonly T[];
  readonly chosen: readonly (string | number)[] | undefined;
  readonly label: (value: T) => string;
  readonly error?: string | undefined;
  /** Shown as toggle chips rather than plain checkboxes. */
  readonly chips?: boolean;
}) {
  const chosen = new Set(props.chosen ?? []);
  return (
    <fieldset className={props.chips === true ? 'checks toggle-chips' : 'checks'}>
      <legend>{props.legend}</legend>
      {props.values.map((value) =>
        props.chips === true ? (
          <label key={String(value)} className="toggle-chip">
            <input
              type="checkbox"
              name={props.name}
              value={String(value)}
              defaultChecked={chosen.has(value)}
            />
            <span>{props.label(value)}</span>
          </label>
        ) : (
          <label key={String(value)} className="checkbox">
            <input
              type="checkbox"
              name={props.name}
              value={String(value)}
              defaultChecked={chosen.has(value)}
            />{' '}
            {props.label(value)}
          </label>
        ),
      )}
      {props.error ? <p className="field-error">{props.error}</p> : null}
    </fieldset>
  );
}

export function Select(props: {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly options: readonly Option[];
  readonly empty?: string;
  readonly hint?: string;
  readonly defaultValue?: string | null | undefined;
  /** With `onChange`: the value is the page's to keep. */
  readonly value?: string;
  readonly onChange?: (value: string) => void;
  readonly error?: string | undefined;
}) {
  const { value, onChange } = props;
  const hintId = props.hint === undefined ? undefined : `${props.id}-hint`;
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      <select
        // A sent form goes back to its first values; a new saved value has to become the first.
        key={value === undefined ? (props.defaultValue ?? '') : undefined}
        id={props.id}
        name={props.name}
        {...(value === undefined ? { defaultValue: props.defaultValue ?? '' } : { value })}
        onChange={
          onChange === undefined
            ? undefined
            : (event) => {
                onChange(event.target.value);
              }
        }
        aria-describedby={hintId}
      >
        {props.empty === undefined ? null : <option value="">{props.empty}</option>}
        {props.options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      {props.hint === undefined ? null : (
        <p id={hintId} className="hint">
          {props.hint}
        </p>
      )}
      <ErrorText id={props.id} message={props.error} />
    </div>
  );
}

export type Errors = Readonly<Record<string, string>> | undefined;
