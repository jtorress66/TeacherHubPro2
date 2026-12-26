'use client';

// Types only: the catalogs stay on the server and load one subject and grade at a time.
import { useEffect, useState } from 'react';
import type { StandardDomain } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { CodesPicker, type PickableCode } from './codes-picker.tsx';
import { categoriesWithCodes, type ChosenList } from './standards-selection.ts';

interface ListedCode {
  readonly code: string;
  readonly description: string;
  readonly domain: StandardDomain;
  readonly course?: string | null;
}

/** Each list's codes come from its own route; the title names the list. */
const lists = {
  own: { route: '/api/standards/own', title: 'planner.ownChooseFor', empty: 'planner.ownNone' },
  pr: { route: '/api/standards/pr', title: 'planner.prChooseFor', empty: 'planner.prNone' },
  cc: { route: '/api/standards/cc', title: 'planner.ccChooseCategory', empty: 'planner.ccNone' },
  texas: {
    route: '/api/standards/state',
    title: 'planner.texasChooseFor',
    empty: 'planner.texasNone',
  },
  washington: {
    route: '/api/standards/state',
    title: 'planner.washingtonChooseFor',
    empty: 'planner.washingtonNone',
  },
  new_jersey: {
    route: '/api/standards/state',
    title: 'planner.new_jerseyChooseFor',
    empty: 'planner.new_jerseyNone',
  },
  montana: {
    route: '/api/standards/state',
    title: 'planner.montanaChooseFor',
    empty: 'planner.montanaNone',
  },
} as const satisfies Record<ChosenList['list'], { route: string; title: string; empty: string }>;

const loaded = new Map<string, Promise<readonly ListedCode[]>>();

function codesFor(selection: ChosenList): Promise<readonly ListedCode[]> {
  const key = `${selection.list}|${selection.subject}|${selection.grade}`;
  let codes = loaded.get(key);
  if (codes === undefined) {
    const { list, subject, grade } = selection;
    const query = new URLSearchParams({ list, subject, grade });
    codes = fetch(`${lists[selection.list].route}?${query.toString()}`).then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as ListedCode[];
    });
    codes.catch(() => loaded.delete(key));
    loaded.set(key, codes);
  }
  return codes;
}

/**
 * The categories the chosen list, subject and grade have codes for. Null while loading, with no
 * list, subject or grade, or when the list could not load: then every category offers its button.
 * The selection is component state, so it only changes identity when the teacher changes it.
 */
export function useCategoriesWithCodes(
  selection: ChosenList | null,
): ReadonlySet<StandardDomain> | null {
  const [found, setFound] = useState<{
    readonly selection: ChosenList;
    readonly domains: ReadonlySet<StandardDomain> | null;
  } | null>(null);
  useEffect(() => {
    if (selection === null) return;
    let current = true;
    codesFor(selection).then(
      (codes) => {
        if (current) setFound({ selection, domains: categoriesWithCodes(codes) });
      },
      () => {
        if (current) setFound({ selection, domains: null });
      },
    );
    return () => {
      current = false;
    };
  }, [selection]);
  return found !== null && found.selection === selection ? found.domains : null;
}

/**
 * "Choose codes" for one standards category, or for all of them: the chosen list's codes for the
 * subject, grade and category, to tick and add to the box.
 */
export function CategoryCodesPicker(props: {
  readonly locale: Locale;
  readonly selection: ChosenList;
  /** Null offers every code of the subject and grade in one list. */
  readonly domain: StandardDomain | null;
  readonly categoryLabel: string;
  /** The id of the category's text box. */
  readonly inputId: string;
  /** The categories with codes in the chosen list; null shows the button everywhere. */
  readonly withCodes: ReadonlySet<StandardDomain> | null;
}) {
  const t = createTranslator(props.locale);
  const { selection, domain } = props;
  if (props.withCodes !== null && domain !== null && !props.withCodes.has(domain)) return null;
  return (
    <CodesPicker
      locale={props.locale}
      button={t('planner.prChoose')}
      buttonLabel={`${t('planner.prChoose')}: ${props.categoryLabel}`}
      title={t(lists[selection.list].title, { category: props.categoryLabel })}
      inputId={props.inputId}
      empty={t(lists[selection.list].empty)}
      separator=", "
      load={async (): Promise<PickableCode[]> =>
        (await codesFor(selection))
          .filter((code) => domain === null || code.domain === domain)
          .map((code) => ({
            code: code.code,
            description: code.description,
            note: code.course ?? null,
          }))
      }
    />
  );
}
