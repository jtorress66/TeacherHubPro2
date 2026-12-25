'use client';

import { useActionState } from 'react';
import type { StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { saveScheduleAction } from '../app/_lib/curriculum-map-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden, Select, type Option } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';

const initial: LiveFormState = {};

/** The school's schedule for one grade: when its year starts, and a month for each standard. */
export function ScheduleForm(props: {
  readonly locale: Locale;
  /** The list, subject, grade and course, as the action reads them. */
  readonly choice: Readonly<Record<string, string>>;
  readonly standards: readonly StandardInfo[];
  /** The twelve months, in the school year's order. */
  readonly months: readonly Option[];
  readonly firstMonth: number | null;
  readonly chosen: Readonly<Record<string, number>>;
}) {
  const { locale, chosen } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveScheduleAction, initial);
  const sent = prefill(state.values);
  // A saved schedule starts the form again, so every box shows what was saved.
  const saved = `${String(props.firstMonth)}|${JSON.stringify(chosen)}`;
  return (
    <form
      action={action}
      className="stack"
      key={`${sent.key}${saved}`}
      aria-label={t('standards.scheduleTitle')}
    >
      <FormAlert message={state.errors?.form ?? state.errors?.months} />
      <Hidden values={{ locale, ...props.choice }} />
      <div className="card schedule-start">
        <Select
          id="schedule-first"
          name="firstMonth"
          label={t('standards.scheduleFirstMonth')}
          hint={t('standards.scheduleFirstHint')}
          empty={t('standards.mapPick')}
          options={[...props.months].sort((a, b) => Number(a.id) - Number(b.id))}
          defaultValue={sent.text('firstMonth', props.firstMonth)}
          error={state.errors?.firstMonth}
        />
      </div>
      <ul className="map-rows">
        {props.standards.map(({ code, description }) => (
          <li key={code} className="map-row schedule-row">
            <p className="map-standard">
              <span className="standard-chip">{code}</span>
              {description === null ? null : <span> {description}</span>}
            </p>
            <select
              name={`month:${code}`}
              aria-label={t('standards.scheduleMonthFor', { code })}
              defaultValue={sent.text(`month:${code}`, chosen[code]) ?? ''}
            >
              <option value="">{t('standards.scheduleNoMonth')}</option>
              {props.months.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <div className="sticky-actions schedule-save">
        <Submit label={t('standards.scheduleSave')} />
      </div>
    </form>
  );
}
