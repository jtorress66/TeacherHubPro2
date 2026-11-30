'use client';

import { useActionState } from 'react';
import { schoolEventKinds } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  addSchoolEventAction,
  postAnnouncementAction,
  type SchoolNewsFormState,
} from '../app/_lib/school-news-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden, Select, TextArea, type Option } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: SchoolNewsFormState = {};

/** Posts news to the whole school (for whoever runs it) or to one of the person's classes. */
export function AnnouncementForm({
  locale,
  canPostToSchool,
  classes,
}: {
  readonly locale: Locale;
  readonly canPostToSchool: boolean;
  readonly classes: readonly Option[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(postAnnouncementAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const audiences: Option[] = [
    ...(canPostToSchool ? [{ id: 'school', name: t('schoolNews.wholeSchool') }] : []),
    ...classes,
  ];
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('schoolNews.newAnnouncement')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === undefined ? null : (
        <p role="status" className="notice">
          {t(state.saved === 'emailing' ? 'schoolNews.postedEmailing' : 'schoolNews.posted')}
        </p>
      )}
      <Select
        id="announcement-audience"
        name="audience"
        label={t('schoolNews.audience')}
        options={audiences}
        defaultValue={sent.text('audience', audiences[0]?.id)}
        error={errors?.classId}
      />
      <Field
        id="announcement-title"
        name="title"
        label={t('schoolNews.title')}
        defaultValue={sent.text('title')}
        error={errors?.title}
      />
      <TextArea
        id="announcement-body"
        name="body"
        label={t('schoolNews.message')}
        rows={6}
        defaultValue={sent.text('body')}
        error={errors?.body}
      />
      <div>
        <label className="checkbox">
          <input
            type="checkbox"
            name="emailFamilies"
            aria-describedby="announcement-email-hint"
            defaultChecked={sent.checked('emailFamilies')}
          />{' '}
          {t('schoolNews.emailFamilies')}
        </label>
        <p id="announcement-email-hint" className="hint">
          {t('schoolNews.emailFamiliesHint')}
        </p>
      </div>
      <div>
        <Submit label={t('schoolNews.post')} />
      </div>
    </form>
  );
}

/** Adds a day with no school, or an event, to the school calendar. */
export function SchoolEventForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(addSchoolEventAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('schoolNews.newEvent')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === 'added' ? (
        <p role="status" className="notice">
          {t('schoolNews.added')}
        </p>
      ) : null}
      <div className="field-row">
        <Select
          id="event-kind"
          name="kind"
          label={t('schoolNews.kind')}
          options={schoolEventKinds.map((kind) => ({
            id: kind,
            name: t(`schoolNews.kind_${kind}`),
          }))}
          defaultValue={sent.text('kind', 'no_school')}
          error={errors?.kind}
        />
        <Field
          id="event-title"
          name="title"
          label={t('schoolNews.eventTitle')}
          defaultValue={sent.text('title')}
          error={errors?.title}
        />
      </div>
      <div className="field-row">
        <Field
          id="event-start"
          name="startDate"
          type="date"
          label={t('schoolNews.startDate')}
          defaultValue={sent.text('startDate')}
          error={errors?.startDate}
        />
        <Field
          id="event-end"
          name="endDate"
          type="date"
          label={t('schoolNews.endDate')}
          defaultValue={sent.text('endDate')}
          error={errors?.endDate}
        />
      </div>
      <Field
        id="event-notes"
        name="notes"
        label={t('schoolNews.notes')}
        defaultValue={sent.text('notes')}
        error={errors?.notes}
      />
      <div>
        <Submit label={t('schoolNews.add')} />
      </div>
    </form>
  );
}
