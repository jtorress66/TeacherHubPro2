'use client';

import { useActionState } from 'react';
import { demoTimes } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { requestDemoAction, type LeadFormState } from '../app/_lib/marketing-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Hidden, Select, TextArea } from './form-fields.tsx';

const initial: LeadFormState = {};
const roles = ['principal', 'school_admin', 'district', 'teacher', 'other'] as const;

/** A school asks to see TeacherHubPro on a day that suits it; the team writes back to confirm. */
export function DemoRequestForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(requestDemoAction, initial);
  if (state.sent === true) {
    return (
      <p role="status" className="notice">
        {t('schoolLeaders.sent')}
      </p>
    );
  }
  const errors = state.errors ?? {};
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack card"
      noValidate
      aria-label={t('schoolLeaders.formTitle')}
      key={sent.key}
    >
      <Hidden values={{ locale, page: `/${locale}/enterprise` }} />
      <FormAlert message={errors.form} />
      <div className="field-row">
        <Field
          id="demo-name"
          name="name"
          label={t('marketing.contactPage.name')}
          defaultValue={sent.text('name')}
          error={errors.name}
          autoComplete="name"
          required
        />
        <Field
          id="demo-email"
          name="email"
          type="email"
          label={t('marketing.contactPage.email')}
          defaultValue={sent.text('email')}
          error={errors.email}
          autoComplete="email"
          required
        />
      </div>
      <div className="field-row">
        <Field
          id="demo-organization"
          name="organization"
          label={t('schoolLeaders.school')}
          defaultValue={sent.text('organization')}
          error={errors.organization}
          required
        />
        <Select
          id="demo-role"
          name="role"
          label={t('marketing.contactPage.role')}
          options={roles.map((role) => ({ id: role, name: t(`marketing.roles.${role}`) }))}
          defaultValue={sent.text('role', 'principal')}
        />
      </div>
      <div className="field-row">
        <Field
          id="demo-day"
          name="day"
          type="date"
          label={t('schoolLeaders.day')}
          defaultValue={sent.text('day')}
          error={errors.day === undefined ? undefined : t('schoolLeaders.dayError')}
          required
        />
        <Select
          id="demo-time"
          name="time"
          label={t('schoolLeaders.time')}
          options={demoTimes.map((time) => ({ id: time, name: t(`schoolLeaders.${time}`) }))}
          defaultValue={sent.text('time', 'morning')}
        />
      </div>
      <div className="field-row">
        <Field
          id="demo-place"
          name="place"
          label={t('schoolLeaders.place')}
          defaultValue={sent.text('place')}
          error={errors.place}
          required
        />
        <Field
          id="demo-teachers"
          name="teachers"
          type="number"
          min={1}
          label={t('schoolLeaders.count')}
          defaultValue={sent.text('teachers')}
          error={errors.teachers}
        />
      </div>
      <TextArea
        id="demo-notes"
        name="notes"
        label={t('schoolLeaders.notes')}
        error={errors.notes}
        defaultValue={sent.text('notes')}
        rows={3}
      />
      <p className="hint">{t('marketing.contactPage.consent')}</p>
      <Submit label={t('schoolLeaders.send')} />
    </form>
  );
}
