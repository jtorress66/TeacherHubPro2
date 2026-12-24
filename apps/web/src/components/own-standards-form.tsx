'use client';

import { startTransition, useActionState, useRef, useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { ownStandardsAction, type OwnStandardsState } from '../app/_lib/own-standards-actions.ts';
import { ErrorText, Hidden } from './form-fields.tsx';
import { Field, FormAlert } from './forms.tsx';
import { TableScroll } from './table-scroll.tsx';

const initial: OwnStandardsState = {};

/** Line ends alike: files use other ones, and browsers change them when they send a form. */
const sameLines = (text: string): string => text.replace(/\r\n?/gu, '\n');

/** A CSV file's text: UTF-8, or the older encoding Excel uses for a plain "CSV". */
async function textOf(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function Preview(props: {
  readonly locale: Locale;
  readonly checked: NonNullable<OwnStandardsState['checked']>;
}) {
  const t = createTranslator(props.locale);
  const { rows, total } = props.checked;
  return (
    <>
      <TableScroll>
        <table className="roster own-preview" aria-label={t('ownStandards.rowsHeading')}>
          <thead>
            <tr>
              <th scope="col">{t('ownStandards.col_line')}</th>
              <th scope="col">{t('ownStandards.col_problem')}</th>
              <th scope="col">{t('ownStandards.col_code')}</th>
              <th scope="col">{t('ownStandards.col_description')}</th>
              <th scope="col">{t('ownStandards.col_subject')}</th>
              <th scope="col">{t('ownStandards.col_grade')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.line} data-problem={row.problem === null ? undefined : 'true'}>
                <th scope="row">{row.line}</th>
                <td>
                  {row.problem === null ? (
                    <span className="row-good">✓ {t('ownStandards.good')}</span>
                  ) : (
                    <span className="row-fix">{row.problem}</span>
                  )}
                </td>
                <td>{row.code}</td>
                <td>{row.description}</td>
                <td>{row.subject}</td>
                <td>{row.grade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      {total > rows.length ? (
        <p className="muted small">{t('ownStandards.moreRows', { shown: rows.length, total })}</p>
      ) : null}
    </>
  );
}

/**
 * Adds or replaces the school's list in three steps on one screen: paste it or choose a file, check
 * every row, then confirm the school may use it and save. Nothing is saved before the last step.
 */
export function OwnStandardsForm(props: {
  readonly locale: Locale;
  readonly name: string;
  readonly replacing: boolean;
}) {
  const t = createTranslator(props.locale);
  const [state, action, pending] = useActionState(ownStandardsAction, initial);
  const [text, setText] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const { errors, checked } = state;
  // A list changed after its check has to be checked again.
  const current =
    checked !== undefined && sameLines(checked.text) === sameLines(text) ? checked : null;
  const ready = current?.problems === 0;

  const send = (intent: 'check' | 'save') => {
    if (form.current === null) return;
    const data = new FormData(form.current);
    data.set('intent', intent);
    data.set('text', text);
    startTransition(() => {
      action(data);
    });
  };

  return (
    <form
      ref={form}
      className="stack own-standards"
      noValidate
      aria-label={t(props.replacing ? 'ownStandards.replace' : 'ownStandards.add')}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        send(ready ? 'save' : 'check');
      }}
    >
      <Hidden values={{ locale: props.locale }} />
      <FormAlert message={errors?.form} />
      <section className="card stack" aria-labelledby="own-step-1">
        <h2 id="own-step-1">{t('ownStandards.step1')}</h2>
        <Field
          id="own-name"
          name="name"
          label={t('ownStandards.name')}
          hint={t('ownStandards.nameHint')}
          defaultValue={props.name}
          error={errors?.name}
        />
        <p className="hint">
          {t('ownStandards.columnsHint')}{' '}
          <a href={`/samples/standards-${props.locale === 'es' ? 'es' : 'en'}.csv`} download>
            {t('ownStandards.sample')}
          </a>
        </p>
        <div className="field">
          <label htmlFor="own-file">{t('ownStandards.file')}</label>
          <input
            id="own-file"
            type="file"
            accept=".csv,text/csv"
            aria-describedby="own-file-hint"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file !== undefined) void textOf(file).then(setText);
            }}
          />
          <p id="own-file-hint" className="hint">
            {t('ownStandards.fileHint')}
          </p>
        </div>
        <div className="field">
          <label htmlFor="own-text">{t('ownStandards.text')}</label>
          <textarea
            id="own-text"
            rows={8}
            wrap="off"
            spellCheck={false}
            value={text}
            aria-invalid={errors?.text ? true : undefined}
            aria-describedby={errors?.text ? 'own-text-error' : undefined}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <ErrorText id="own-text" message={errors?.text} />
        </div>
        <div>
          <button
            type="button"
            className={ready ? 'button secondary' : 'button'}
            disabled={pending || text.trim() === ''}
            onClick={() => {
              send('check');
            }}
          >
            {t('ownStandards.check')}
          </button>
        </div>
      </section>
      {current === null ? null : (
        <section className="card stack" aria-labelledby="own-step-2">
          <h2 id="own-step-2">{t('ownStandards.step2')}</h2>
          <p role="status" className={ready ? 'notice' : 'row-fix'}>
            {ready
              ? t('ownStandards.ready', { count: current.standards })
              : t('ownStandards.fix', { count: current.problems })}
          </p>
          <Preview locale={props.locale} checked={current} />
        </section>
      )}
      {ready ? (
        <section className="card stack" aria-labelledby="own-step-3">
          <h2 id="own-step-3">{t('ownStandards.step3')}</h2>
          <div className="field">
            <label className="checkbox">
              <input
                type="checkbox"
                name="allowed"
                aria-invalid={errors?.allowed ? true : undefined}
                aria-describedby={errors?.allowed ? 'own-allowed-error' : 'own-allowed-hint'}
              />{' '}
              {t('ownStandards.allowed')}
            </label>
            <p id="own-allowed-hint" className="hint">
              {t('ownStandards.allowedHint')}
            </p>
            <ErrorText id="own-allowed" message={errors?.allowed} />
          </div>
          {props.replacing ? <p className="muted">{t('ownStandards.replaceNote')}</p> : null}
          <button type="submit" className="button" disabled={pending}>
            {t('ownStandards.save')}
          </button>
        </section>
      ) : null}
    </form>
  );
}
