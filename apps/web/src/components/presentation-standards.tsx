'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  savePresentationStandardsAction,
  type AssistantFormState,
} from '../app/_lib/assistant-actions.ts';
import { prefill } from '../server/form-values.ts';
import type { StandardsOptions } from '../server/plan-standards-options.ts';
import { CategoryCodesPicker } from './category-codes-picker.tsx';
import { CodesBox } from './codes-box.tsx';
import { Hidden, type Option } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { ListChoice, nameOfSubject } from './plan-standards.tsx';
import { chosenOf, chooseList, withClassGrade } from './standards-selection.ts';

const initial: AssistantFormState = {};
const boxId = 'presentation-standards';

/**
 * The classes a presentation is for and the standards it teaches, in two steps. They count as
 * planned on those classes' curriculum maps; nothing is ticked or chosen for the teacher.
 */
export function PresentationStandards(props: {
  readonly locale: Locale;
  readonly presentationId: string;
  readonly classes: readonly Option[];
  readonly classIds: readonly string[];
  readonly standards: readonly string[];
  readonly options: StandardsOptions;
}) {
  const { locale, options, classes } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(savePresentationStandardsAction, initial);
  const [selection, setSelection] = useState(() => chooseList(options.start, options));
  const sent = prefill(state.values);
  const errors = state.errors;
  const codes = sent.text('standards', props.standards.join(', ')) ?? '';
  const ticked = new Set(sent.all('classIds', props.classIds));
  const chosen = chosenOf(selection);
  const planned = classes.filter(({ id }) => props.classIds.includes(id));
  const missing =
    props.standards.length > 0 && planned.length === 0
      ? t('presentations.standardsNeedClass')
      : props.standards.length === 0 && planned.length > 0
        ? t('presentations.standardsNeedCodes')
        : null;
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('presentations.standardsForm')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, presentationId: props.presentationId }} />
      <p>{t('presentations.standardsIntro')}</p>
      <FormAlert message={errors?.form} />
      {state.saved ? (
        <p role="status" className="notice">
          {t('presentations.standardsSaved')}
        </p>
      ) : null}
      {missing === null ? null : <p className="notice">{missing}</p>}
      {props.standards.length === 0 || planned.length === 0 ? null : (
        <p>
          {t('presentations.standardsPlanned')}{' '}
          {planned.map(({ id, name }, i) => (
            <span key={id}>
              {i === 0 ? null : ', '}
              <Link href={`/${locale}/app/classes/${id}/curriculum-map`}>{name}</Link>
            </span>
          ))}
        </p>
      )}
      <fieldset className="stack">
        <legend>{t('presentations.standardsClasses')}</legend>
        {classes.map(({ id, name }) => (
          <label key={id} className="checkbox">
            <input
              type="checkbox"
              name="classIds"
              value={id}
              defaultChecked={ticked.has(id)}
              onChange={(event) => {
                if (!event.target.checked) return;
                const grade = options.classGrades[id] ?? null;
                setSelection((now) => withClassGrade(now, grade, options));
              }}
            />{' '}
            {name}
          </label>
        ))}
      </fieldset>
      <fieldset className="stack plan-standards">
        <legend>{t('presentations.standardsCodes')}</legend>
        <ListChoice
          locale={locale}
          prefix={boxId}
          options={options}
          selection={selection}
          onSelect={setSelection}
        />
        {selection.list !== 'none' && chosen === null ? (
          <p className="hint">{t('planner.listPickFirst')}</p>
        ) : null}
        <CodesBox
          initial={codes.split(/[\s,;]+/u).filter((code) => code !== '')}
          described={options.described}
          onCodes={() => undefined}
        >
          <Field
            id={boxId}
            name="standards"
            label={t('presentations.standardsBox')}
            hint={t('planner.codesHint')}
            defaultValue={codes}
            error={errors?.standards}
            autoComplete="off"
          />
          {chosen === null ? null : (
            <CategoryCodesPicker
              locale={locale}
              selection={chosen}
              withCodes={null}
              domain={null}
              categoryLabel={nameOfSubject(t, chosen.list, chosen.subject)}
              inputId={boxId}
            />
          )}
        </CodesBox>
      </fieldset>
      <Submit label={t('presentations.standardsSave')} />
    </form>
  );
}
