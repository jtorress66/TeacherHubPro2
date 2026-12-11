'use client';

// Types only: the catalog itself stays on the server and loads one subject and grade at a time.
import type { PrChoice, PrSubject, StandardDomain } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { CodesPicker } from './codes-picker.tsx';

interface PrCode {
  readonly code: string;
  readonly description: string;
  readonly domain: StandardDomain;
  readonly course: string | null;
}

/** Which Puerto Rico list the plan's pickers show: a subject and a grade or school level. */
export interface PrSelection {
  readonly subject: PrSubject | '';
  readonly grade: PrChoice | '';
}

const loaded = new Map<string, Promise<readonly PrCode[]>>();

function codesFor(subject: PrSubject, grade: PrChoice): Promise<readonly PrCode[]> {
  const key = `${subject}|${grade}`;
  let codes = loaded.get(key);
  if (codes === undefined) {
    const query = new URLSearchParams({ subject, grade });
    codes = fetch(`/api/standards/pr?${query.toString()}`).then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as PrCode[];
    });
    codes.catch(() => loaded.delete(key));
    loaded.set(key, codes);
  }
  return codes;
}

/**
 * "Choose codes" for one standards category: the chosen Puerto Rico subject and grade's codes for
 * that category, to tick and add to the category's box.
 */
export function PrCodesPicker(props: {
  readonly locale: Locale;
  readonly selection: PrSelection;
  readonly domain: StandardDomain;
  readonly categoryLabel: string;
  /** The id of the category's text box. */
  readonly inputId: string;
}) {
  const t = createTranslator(props.locale);
  const { subject, grade } = props.selection;
  if (subject === '' || grade === '') return null;
  return (
    <CodesPicker
      locale={props.locale}
      button={t('planner.prChoose')}
      buttonLabel={`${t('planner.prChoose')}: ${props.categoryLabel}`}
      title={t('planner.prChooseFor', { category: props.categoryLabel })}
      inputId={props.inputId}
      separator=", "
      load={async () =>
        (await codesFor(subject, grade))
          .filter((code) => code.domain === props.domain)
          .map((code) => ({ code: code.code, description: code.description, note: code.course }))
      }
    />
  );
}
