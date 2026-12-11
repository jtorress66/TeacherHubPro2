'use client';

// Types only: the catalogs stay on the server and load one subject and grade at a time.
import type { StandardDomain } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { CodesPicker, type PickableCode } from './codes-picker.tsx';
import type { StandardsSelection } from './standards-selection.ts';

interface ListedCode {
  readonly code: string;
  readonly description: string;
  readonly domain: StandardDomain;
  readonly course?: string | null;
}

type ChosenList = Exclude<StandardsSelection, { list: 'none' }>;

/** Each list's codes come from its own route; the title names the list. */
const lists = {
  pr: { route: '/api/standards/pr', title: 'planner.prChooseFor' },
  cc: { route: '/api/standards/cc', title: 'planner.ccChooseCategory' },
} as const satisfies Record<ChosenList['list'], { route: string; title: string }>;

const loaded = new Map<string, Promise<readonly ListedCode[]>>();

function codesFor(selection: ChosenList): Promise<readonly ListedCode[]> {
  const key = `${selection.list}|${selection.subject}|${selection.grade}`;
  let codes = loaded.get(key);
  if (codes === undefined) {
    const query = new URLSearchParams({ subject: selection.subject, grade: selection.grade });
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
 * "Choose codes" for one standards category: the chosen list's (Puerto Rico or US Common Core)
 * codes for the subject, grade and that category, to tick and add to the category's box.
 */
export function CategoryCodesPicker(props: {
  readonly locale: Locale;
  readonly selection: StandardsSelection;
  readonly domain: StandardDomain;
  readonly categoryLabel: string;
  /** The id of the category's text box. */
  readonly inputId: string;
}) {
  const t = createTranslator(props.locale);
  const { selection } = props;
  if (selection.list === 'none') return null;
  return (
    <CodesPicker
      locale={props.locale}
      button={t('planner.prChoose')}
      buttonLabel={`${t('planner.prChoose')}: ${props.categoryLabel}`}
      title={t(lists[selection.list].title, { category: props.categoryLabel })}
      inputId={props.inputId}
      separator=", "
      load={async (): Promise<PickableCode[]> =>
        (await codesFor(selection))
          .filter((code) => code.domain === props.domain)
          .map((code) => ({
            code: code.code,
            description: code.description,
            note: code.course ?? null,
          }))
      }
    />
  );
}
