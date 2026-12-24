import { useState } from 'react';
import Link from 'next/link';
import {
  isUsState,
  listForState,
  stateListIds,
  usStates,
  type StandardsListId,
  type StateListId,
  type StateStandards,
} from '@thp/domain';
import { createTranslator, stateCodes, stateName, type Locale } from '@thp/i18n';

const isBuiltIn = (standards: StateStandards): standards is StateListId | 'puerto_rico' =>
  standards === 'puerto_rico' || (stateListIds as readonly string[]).includes(standards);

/** The lists with every main subject; the others leave some for the school to upload. */
const complete: readonly StateStandards[] = ['texas', 'puerto_rico'];

/**
 * "Find your state": which standards the state's schools work with, and the next step. A built-in
 * list can be made the school's main one. A state without one says so, and its schools use US
 * Common Core or upload their own codes.
 */
export function StateFinder(props: {
  readonly locale: Locale;
  /** The school's saved main list. */
  readonly main: string;
  readonly hasOwn: boolean;
  readonly onUse: (list: StandardsListId) => void;
}) {
  const { locale, main } = props;
  const t = createTranslator(locale);
  const [chosen, setChosen] = useState('');
  const names = stateCodes
    .map((id) => ({ id, name: stateName(locale, id) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const state = isUsState(chosen) ? { code: chosen, ...usStates[chosen] } : null;
  const own = state === null ? null : listForState[state.standards];
  const list = own ?? 'common_core';
  const uploads = state !== null && !complete.includes(state.standards);
  return (
    <section className="state-finder stack" aria-labelledby="state-finder-heading">
      <h3 id="state-finder-heading">{t('stateFinder.title')}</h3>
      <div className="field">
        <label htmlFor="state-finder">{t('stateFinder.label')}</label>
        {/* Not one of the school form's own fields: saving that form must not empty it. */}
        <select
          id="state-finder"
          form="state-finder"
          value={chosen}
          onChange={(event) => {
            setChosen(event.target.value);
          }}
        >
          <option value="">{t('stateFinder.pick')}</option>
          {names.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div role="status" className="stack">
        {state === null ? null : (
          <p>
            {t(
              isBuiltIn(state.standards)
                ? `stateFinder.builtIn_${state.standards}`
                : `stateFinder.${state.standards}`,
              { state: stateName(locale, state.code) },
            )}
          </p>
        )}
        {state !== null && list === main ? (
          <p className="notice">
            ✓ {t(own === null ? 'stateFinder.usesCommonCore' : 'stateFinder.isMain')}
          </p>
        ) : null}
      </div>
      {state === null ? null : (
        <div className="actions">
          {list === main ? null : (
            <button
              type="button"
              className="button"
              onClick={() => {
                props.onUse(list);
              }}
            >
              {t(own === null ? 'stateFinder.useCommonCore' : 'stateFinder.use')}
            </button>
          )}
          {uploads ? (
            <Link
              className={list === main ? 'button' : 'button secondary'}
              href={`/${locale}/app/standards/own`}
            >
              {t(props.hasOwn ? 'stateFinder.seeOwn' : 'stateFinder.upload')}
            </Link>
          ) : null}
          {state.page === null ? null : (
            <a href={state.page} target="_blank" rel="noreferrer">
              {t('stateFinder.official')} {t('stateFinder.newTab')}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
