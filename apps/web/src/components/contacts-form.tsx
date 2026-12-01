'use client';

import { useActionState } from 'react';
import {
  contactRelationships,
  maxEmergencyContacts,
  maxGuardianContacts,
  type StudentContacts,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { saveStudentContactsAction, type ContactsFormState } from '../app/_lib/contacts-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden, Select } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: ContactsFormState = {};
const rows = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** A student's guardians (two rows) and emergency contacts (three rows); blank rows are dropped. */
export function ContactsForm({
  locale,
  classId,
  studentId,
  contacts,
}: {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  readonly contacts: StudentContacts | null;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveStudentContactsAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const relationships = contactRelationships.map((r) => ({
    id: r,
    name: t(`contacts.rel_${r}`),
  }));
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('contacts.heading')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, classId, studentId }} />
      <FormAlert message={errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('contacts.saved')}
        </p>
      ) : null}
      <p className="hint">{t('contacts.blankHint')}</p>
      {rows(maxGuardianContacts).map((i) => {
        const saved = contacts?.guardians[i];
        const name = (field: string) => `guardians.${String(i)}.${field}`;
        return (
          <fieldset key={`g${String(i)}`} className="application-part stack">
            <legend>{t('contacts.guardianHeading', { n: i + 1 })}</legend>
            <Field
              name={name('name')}
              label={t('contacts.name')}
              defaultValue={sent.text(name('name'), saved?.name)}
              error={errors?.[name('name')]}
            />
            <Select
              id={name('relationship')}
              name={name('relationship')}
              label={t('contacts.relationship')}
              options={relationships}
              defaultValue={sent.text(name('relationship'), saved?.relationship ?? 'guardian')}
              error={errors?.[name('relationship')]}
            />
            <Field
              name={name('email')}
              type="email"
              label={t('contacts.email')}
              defaultValue={sent.text(name('email'), saved?.email)}
              error={errors?.[name('email')]}
            />
            <Field
              name={name('cellPhone')}
              type="tel"
              label={t('contacts.cellPhone')}
              defaultValue={sent.text(name('cellPhone'), saved?.cellPhone)}
              error={errors?.[name('cellPhone')]}
            />
            <Field
              name={name('workPhone')}
              type="tel"
              label={t('contacts.workPhone')}
              defaultValue={sent.text(name('workPhone'), saved?.workPhone)}
              error={errors?.[name('workPhone')]}
            />
            <label className="checkbox">
              <input
                type="checkbox"
                name={name('canPickUp')}
                defaultChecked={
                  state.values === undefined
                    ? (saved?.canPickUp ?? true)
                    : sent.checked(name('canPickUp'))
                }
              />{' '}
              {t('contacts.canPickUp')}
            </label>
          </fieldset>
        );
      })}
      {rows(maxEmergencyContacts).map((i) => {
        const saved = contacts?.emergency[i];
        const name = (field: string) => `emergency.${String(i)}.${field}`;
        return (
          <fieldset key={`e${String(i)}`} className="application-part stack">
            <legend>{t('contacts.emergencyHeading', { n: i + 1 })}</legend>
            <Field
              name={name('name')}
              label={t('contacts.name')}
              defaultValue={sent.text(name('name'), saved?.name)}
              error={errors?.[name('name')]}
            />
            <Select
              id={name('relationship')}
              name={name('relationship')}
              label={t('contacts.relationship')}
              options={relationships}
              defaultValue={sent.text(name('relationship'), saved?.relationship ?? 'relative')}
              error={errors?.[name('relationship')]}
            />
            <Field
              name={name('phone')}
              type="tel"
              label={t('contacts.phone')}
              defaultValue={sent.text(name('phone'), saved?.phone)}
              error={errors?.[name('phone')]}
            />
          </fieldset>
        );
      })}
      <div>
        <Submit label={t('contacts.save')} />
      </div>
    </form>
  );
}
