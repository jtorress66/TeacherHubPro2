import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { assignableRoles, type SchoolId } from '@thp/domain';
import type { SchoolTrial } from '@thp/application';
import { createTranslator } from '@thp/i18n';
import { ActivityLog } from '../../../../../../components/activity-log.tsx';
import {
  DeleteForm,
  EndTrialForm,
  EraseSchoolForm,
  NewUserForm,
  PreviewForm,
  SchoolDetailsForm,
  TransferForm,
  TrialForm,
} from '../../../../../../components/admin-forms.tsx';
import { SuperAdminNav } from '../../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; schoolId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * What the school's trial looks like: running (can be extended or ended now), ended (can be
 * extended), or paid.
 */
function trialLine(
  t: ReturnType<typeof createTranslator>,
  trial: SchoolTrial | null,
  format: (date: Date) => string,
): { readonly text: string; readonly extendable: boolean; readonly running: boolean } {
  if (trial === null) return { text: t('superAdmin.trialNone'), extendable: false, running: false };
  const date = format(trial.trialEndsAt);
  if (trial.status === 'trialing' && trial.trialEndsAt.getTime() > Date.now()) {
    return { text: t('superAdmin.trialEnds', { date }), extendable: true, running: true };
  }
  if (trial.status === 'trialing' || trial.status === 'expired') {
    return { text: t('superAdmin.trialEnded', { date }), extendable: true, running: false };
  }
  return { text: t('superAdmin.trialPaid'), extendable: false, running: false };
}

/**
 * One school: its details, free trial, classes and users, a new user, handing classes over, and
 * delete.
 */
export default async function SchoolPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { schoolId } = await props.params;
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const id = schoolId as SchoolId;
  const [schools, classes, users, trial] = await Promise.all([
    app.listSchools.execute({ actor: user }),
    app.listSchoolClasses.execute({ actor: user, schoolId: id }),
    app.listSchoolUsers.execute({ actor: user, schoolId: id }),
    app.getSchoolTrial.execute({ actor: user, schoolId: id }),
  ]);
  if (!schools.ok || !classes.ok || !users.ok || !trial.ok) notFound();
  const row = schools.value.find((found) => found.school.id === id);
  if (row === undefined) notFound();
  const { school } = row;
  // Ending or extending trials and deleting schools are the app owner's decisions alone.
  const owner = app.extendSchoolTrial.isOpenTo(user);
  const names = new Map(users.value.map(({ user: person }) => [person.id, person.name]));
  names.set(user.id, user.name);
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: await teacherTimeZone(),
  });
  const trialState = trialLine(t, trial.value, (date) => day.format(date));
  const base = `/${locale}/app/super-admin/schools/${school.id}`;

  return (
    <section className="stack">
      <h1>{school.name}</h1>
      <SuperAdminNav locale={locale} />
      <section className="card stack" aria-labelledby="school-details-heading">
        <h2 id="school-details-heading">{t('superAdmin.saveSchool')}</h2>
        <SchoolDetailsForm locale={locale} school={school} />
      </section>
      <section className="card stack" aria-labelledby="school-trial-heading">
        <h2 id="school-trial-heading">{t('superAdmin.trialHeading')}</h2>
        <p>{trialState.text}</p>
        {owner && trialState.extendable ? (
          <>
            <p className="hint">{t('superAdmin.trialHint')}</p>
            <TrialForm locale={locale} schoolId={school.id} />
          </>
        ) : null}
        {owner && trialState.running ? <EndTrialForm locale={locale} schoolId={school.id} /> : null}
        {owner ? null : <p className="hint">{t('superAdmin.ownerOnlyControls')}</p>}
      </section>
      <section className="card stack" aria-labelledby="school-preview-heading">
        <h2 id="school-preview-heading">{t('superAdmin.previewHeading')}</h2>
        <p>{school.preview ? t('superAdmin.previewOn') : t('superAdmin.previewOff')}</p>
        <p className="hint">{t('superAdmin.previewHint')}</p>
        {app.setSchoolPreview.isOpenTo(user) ? (
          <PreviewForm locale={locale} schoolId={school.id} on={school.preview} />
        ) : null}
      </section>
      <section className="card stack" aria-labelledby="school-users-heading">
        <h2 id="school-users-heading">{t('superAdmin.schoolUsers')}</h2>
        <ul className="list" aria-label={t('superAdmin.schoolUsers')}>
          {users.value.map(({ user: person, classes: count }) => (
            <li key={person.id}>
              <Link href={`${base}/users/${person.id}`}>{person.name}</Link>{' '}
              <span className="hint">
                {person.email} · {t(`admin.role_${person.role}`)} · {t('admin.classes')}: {count}
              </span>
            </li>
          ))}
        </ul>
        <h3>{t('superAdmin.newUser')}</h3>
        <NewUserForm
          locale={locale}
          schoolId={school.id}
          roles={assignableRoles(user, getAppContainer().ownerEmail)}
        />
      </section>
      <section className="card stack" aria-labelledby="school-classes-heading">
        <h2 id="school-classes-heading">{t('superAdmin.schoolClasses')}</h2>
        {classes.value.length === 0 ? (
          <p className="muted">{t('superAdmin.noClasses')}</p>
        ) : (
          <ul className="list" aria-label={t('superAdmin.schoolClasses')}>
            {classes.value.map((cls) => (
              <li key={cls.id}>
                {cls.name} <span className="hint">{names.get(cls.teacherId) ?? ''}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card stack" aria-labelledby="school-transfer-heading">
        <h2 id="school-transfer-heading">{t('admin.transfer')}</h2>
        <p className="hint">{t('admin.transferIntro')}</p>
        <TransferForm
          locale={locale}
          schoolId={school.id}
          teachers={users.value.map(({ user: person }) => ({ id: person.id, name: person.name }))}
        />
      </section>
      <ActivityLog locale={locale} actor={user} schoolId={school.id} names={names} />
      {owner && row.closed ? (
        <section className="card stack" aria-labelledby="erase-school-heading">
          <h2 id="erase-school-heading">{t('superAdmin.eraseHeading')}</h2>
          <EraseSchoolForm locale={locale} schoolId={school.id} schoolName={school.name} />
        </section>
      ) : null}
      {owner ? <DeleteForm locale={locale} kind="school" schoolId={school.id} /> : null}
    </section>
  );
}
