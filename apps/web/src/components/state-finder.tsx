import { useState } from 'react';
import Link from 'next/link';
import { isUsState, listForState, usStates, type StandardsListId } from '@thp/domain';
import { createTranslator, stateCodes, stateName, type Locale } from '@thp/i18n';

/**
 * "Find your state": which standards the state's schools work with, and the next step. A built-in
 * list can be made the school's main one; any other is added from the state's official page.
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
  const list = state === null ? null : listForState[state.standards];
  // Every state but the fully built-in ones has subjects its schools add themselves.
  const addsOwn = state !== null && (list === null || list === 'common_core');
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
              state.standards === 'texas' || state.standards === 'puerto_rico'
                ? `stateFinder.builtIn_${state.standards}`
                : `stateFinder.${state.standards}`,
              { state: stateName(locale, state.code) },
            )}
          </p>
        )}
        {list !== null && list === main ? (
          <p className="notice">✓ {t('stateFinder.isMain')}</p>
        ) : null}
      </div>
      {state === null ? null : (
        <div className="actions">
          {list === null || list === main ? null : (
            <button
              type="button"
              className="button"
              onClick={() => {
                props.onUse(list);
              }}
            >
              {t('stateFinder.use')}
            </button>
          )}
          {addsOwn ? (
            <Link
              className={list === null ? 'button' : 'button secondary'}
              href={`/${locale}/app/standards/own`}
            >
              {t(props.hasOwn ? 'stateFinder.seeOwn' : 'ownStandards.add')}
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
