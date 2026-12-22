'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import {
  helpedAnswers,
  maxObservationDetail,
  observationSettings,
  sightingsByArea,
  supportsByArea,
  type Observation,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../../app/_lib/live-actions.ts';
import { saveObservationAction } from '../../app/_lib/observation-actions.ts';
import { prefill, type Prefill } from '../../server/form-values.ts';
import { ErrorText, Hidden, Select, TextArea } from '../form-fields.tsx';
import { Field, FormAlert, Submit } from '../forms.tsx';

const initial: LiveFormState = {};

interface FormProps {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  /** Today where the teacher is; no later day can be logged. */
  readonly today: string;
  /** The entry being changed; null to log a new one. */
  readonly entry: Observation | null;
  readonly cancelHref: string;
}

/** The six areas to open, each with what may have been seen as large chips to tap. */
function Sightings(props: { readonly locale: Locale; readonly start: readonly string[] }) {
  const t = createTranslator(props.locale);
  const [chosen, setChosen] = useState<readonly string[]>(props.start);
  return (
    <div className="sight-areas">
      {sightingsByArea().map(({ area, sightings }) => {
        const count = sightings.filter((sighting) => chosen.includes(sighting)).length;
        const hasStart = sightings.some((sighting) => props.start.includes(sighting));
        return (
          <details key={area} className={`sight-area area-${area}`} open={hasStart}>
            <summary>
              <span className="area-dot" aria-hidden="true" />
              <span>{t(`skills.supportArea_${area}`)}</span>
              {count === 0 ? null : (
                <span className="chip sight-count">{t('observe.chosen', { count })}</span>
              )}
            </summary>
            <div className="sight-chips" role="group" aria-label={t(`skills.supportArea_${area}`)}>
              {sightings.map((sighting) => (
                <label key={sighting} className="sight-chip">
                  <input
                    type="checkbox"
                    name="sightings"
                    value={sighting}
                    checked={chosen.includes(sighting)}
                    onChange={(event) => {
                      const on = event.target.checked;
                      setChosen((before) =>
                        on ? [...before, sighting] : before.filter((one) => one !== sighting),
                      );
                    }}
                  />
                  <span>{t(`observe.sighting_${sighting}`)}</span>
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

/** Where, in a few words, what was tried and whether it helped: all optional. */
function Details(props: {
  readonly locale: Locale;
  readonly entry: Observation | null;
  readonly sent: Prefill;
  readonly errors: LiveFormState['errors'];
}) {
  const t = createTranslator(props.locale);
  const { entry, sent, errors } = props;
  const helped = sent.text('helped', entry?.helped ?? '') ?? '';
  const open =
    (entry !== null && (entry.setting ?? entry.detail ?? entry.tried) !== null) ||
    errors?.detail !== undefined ||
    errors?.tried !== undefined;
  return (
    <details className="sight-more" open={open}>
      <summary>{t('observe.more')}</summary>
      <div className="stack">
        <div className="sight-fields">
          <Select
            id="observation-setting"
            name="setting"
            label={t('observe.setting')}
            empty={t('observe.settingNone')}
            options={observationSettings.map((id) => ({ id, name: t(`observe.setting_${id}`) }))}
            defaultValue={sent.text('setting', entry?.setting)}
          />
          <Select
            id="observation-tried"
            name="tried"
            label={t('observe.tried')}
            empty={t('observe.triedNone')}
            options={supportsByArea().flatMap(({ supports }) =>
              supports.map((id) => ({ id, name: t(`skills.support_${id}`) })),
            )}
            defaultValue={sent.text('tried', entry?.tried)}
            error={errors?.tried}
          />
        </div>
        <fieldset className="sight-helped">
          <legend>{t('observe.helped')}</legend>
          {['', ...helpedAnswers].map((answer) => (
            <label key={answer} className="checkbox">
              <input type="radio" name="helped" value={answer} defaultChecked={helped === answer} />{' '}
              {answer === ''
                ? t('observe.helpedNone')
                : t(`observe.helped_${answer as (typeof helpedAnswers)[number]}`)}
            </label>
          ))}
        </fieldset>
        <TextArea
          id="observation-detail"
          name="detail"
          label={t('observe.detail')}
          hint={t('observe.detailHint')}
          rows={2}
          defaultValue={sent.text('detail', entry?.detail)?.slice(0, maxObservationDetail * 2)}
          error={errors?.detail}
        />
      </div>
    </details>
  );
}

/** Logs what the teacher saw in a few taps, or changes one of their entries. */
export function ObservationForm(props: FormProps) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(saveObservationAction, initial);
  const { entry } = props;
  const sent = prefill(state.values);
  const { errors } = state;
  const title = t(entry === null ? 'observe.quickTitle' : 'observe.editTitle');
  return (
    <form
      key={`${entry?.id ?? 'new'}-${sent.key}`}
      action={action}
      className="stack"
      noValidate
      aria-label={title}
    >
      <Hidden
        values={{
          locale: props.locale,
          classId: props.classId,
          studentId: props.studentId,
          observationId: entry?.id ?? '',
        }}
      />
      <FormAlert message={errors?.form} />
      <Sightings
        locale={props.locale}
        start={sent.all('sightings', [...(entry?.sightings ?? [])])}
      />
      <ErrorText id="sightings" message={errors?.sightings} />
      <Field
        id="observation-day"
        name="seenOn"
        type="date"
        label={t('observe.seenOn')}
        max={props.today}
        defaultValue={sent.text('seenOn', entry?.seenOn ?? props.today)}
        error={errors?.seenOn}
      />
      <Details locale={props.locale} entry={entry} sent={sent} errors={errors} />
      <div className="button-row">
        <Submit label={t(entry === null ? 'observe.save' : 'observe.saveChanges')} />
        {entry === null ? null : (
          <Link className="button secondary" href={props.cancelHref}>
            {t('observe.cancel')}
          </Link>
        )}
      </div>
    </form>
  );
}
