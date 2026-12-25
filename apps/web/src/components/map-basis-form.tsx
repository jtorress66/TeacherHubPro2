'use client';

import { useActionState } from 'react';
import { assistantSubjects, gradeLevels } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden, Select } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';
import { StandardsListSelect, type SchoolLists } from './standards-list-select.tsx';

const initial: LiveFormState = {};

/** What a map or a schedule follows: a list, a subject, a grade and, in some, a course. */
export function MapBasisForm(props: {
  readonly locale: Locale;
  /** The form's name. */
  readonly label: string;
  readonly action: (state: LiveFormState, data: FormData) => Promise<LiveFormState>;
  /** What else the action needs, such as the class. */
  readonly hidden?: Readonly<Record<string, string>>;
  readonly hints: { readonly list: string; readonly course: string };
  readonly lists: SchoolLists;
  /** What it follows now, or what the class itself says; empty where nothing tells. */
  readonly start: { readonly subject: string; readonly grade: string; readonly course?: string };
  readonly submit: string;
}) {
  const { locale, start } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(props.action, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="stack" key={sent.key} aria-label={props.label}>
      <FormAlert message={state.errors?.form} />
      <Hidden values={{ locale, ...props.hidden }} />
      <div className="field-row">
        <Select
          id="map-subject"
          name="subject"
          label={t('standards.subject')}
          empty={t('standards.mapPick')}
          options={assistantSubjects
            .filter((id) => id !== 'english_language')
            .map((id) => ({ id, name: t(`assistant.subject_${id}`) }))}
          defaultValue={sent.text('subject', start.subject)}
          error={state.errors?.subject}
        />
        <Select
          id="map-grade"
          name="grade"
          label={t('standards.grade')}
          empty={t('standards.mapPick')}
          options={gradeLevels.map((id) => ({ id, name: id === 'K' ? t('drafts.grade_K') : id }))}
          defaultValue={sent.text('grade', start.grade)}
          error={state.errors?.grade}
        />
      </div>
      <StandardsListSelect
        locale={locale}
        lists={props.lists}
        sent={sent}
        errors={state.errors}
        course={start.course}
        hints={props.hints}
      />
      <Submit label={props.submit} />
    </form>
  );
}
