import { standardsListIds, type StandardsListId } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { Select } from './form-fields.tsx';
import type { Prefill } from '../server/form-values.ts';

/** The lists a school can choose from: its main one, and its own by name when it added one. */
export interface SchoolLists {
  readonly main: StandardsListId;
  readonly ownName: string | null;
}

/** The lists by name, for a choice on a form. The school's own appears only once it is added. */
export const standardsListOptions = (locale: Locale, ownName: string | null) => {
  const t = createTranslator(locale);
  return standardsListIds
    .filter((id) => id !== 'own' || ownName !== null)
    .map((id) => ({ id, name: id === 'own' ? (ownName ?? '') : t(`standards.set_${id}`) }));
};

/** The list the AI may take codes from; it starts on the school's main list. */
export function StandardsListSelect(props: {
  readonly locale: Locale;
  readonly lists: SchoolLists;
  readonly sent: Prefill;
  readonly error?: string | undefined;
}) {
  const t = createTranslator(props.locale);
  return (
    <Select
      id="ai-standards-list"
      name="standardsList"
      label={t('planner.standardsList')}
      hint={t('planner.standardsListHint')}
      options={standardsListOptions(props.locale, props.lists.ownName)}
      defaultValue={props.sent.text('standardsList', props.lists.main)}
      error={props.error}
    />
  );
}
