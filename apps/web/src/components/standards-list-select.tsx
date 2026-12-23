import { standardsListIds, type StandardsListId } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { Select } from './form-fields.tsx';
import type { Prefill } from '../server/form-values.ts';

/** The official lists by name, for a choice on a form. */
export const standardsListOptions = (locale: Locale) => {
  const t = createTranslator(locale);
  return standardsListIds.map((id) => ({ id, name: t(`standards.set_${id}`) }));
};

/** The official list the AI may take codes from; it starts on the school's main list. */
export function StandardsListSelect(props: {
  readonly locale: Locale;
  readonly schoolList: StandardsListId;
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
      options={standardsListOptions(props.locale)}
      defaultValue={props.sent.text('standardsList', props.schoolList)}
      error={props.error}
    />
  );
}
