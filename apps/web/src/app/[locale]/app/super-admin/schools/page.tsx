import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { SchoolDetailsForm } from '../../../../../components/admin-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { superAdminSampleLabel } from '../../../../../server/sample-school.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

type Props = LocaleParams & {
  readonly searchParams: Promise<{ show?: string; erased?: string }>;
};

/** Every school with its counts (or only those whose trial or plan ended), and a new one. */
export default async function SchoolsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const timeZone = await teacherTimeZone();
  const schools = await getAppContainer().listSchools.execute({ actor: user });
  if (!schools.ok) notFound();
  const base = `/${locale}/app/super-admin/schools`;
  const { show, erased } = await props.searchParams;
  const onlyClosed = show === 'closed';
  const rows = onlyClosed ? schools.value.filter((row) => row.closed) : schools.value;

  return (
    <section className="stack">
      <h1>{t('superAdmin.schools')}</h1>
      <SuperAdminNav locale={locale} />
      {erased === '1' ? (
        <p role="status" className="notice">
          {t('superAdmin.erased')}
        </p>
      ) : null}
      <nav className="actions" aria-label={t('superAdmin.schoolFilter')}>
        <Link href={base} aria-current={onlyClosed ? undefined : 'page'} className="chip">
          {t('superAdmin.filterAll')}
        </Link>
        <Link
          href={`${base}?show=closed`}
          aria-current={onlyClosed ? 'page' : undefined}
          className="chip"
        >
          {t('superAdmin.filterClosed')}
        </Link>
      </nav>
      {rows.length === 0 ? <p className="muted">{t('superAdmin.noSchoolsHere')}</p> : null}
      <ul className="list" aria-label={t('superAdmin.schools')}>
        {rows.map(({ school, counts, sample, closed, ownerEmail }) => (
          <li key={school.id}>
            <Link href={`${base}/${school.id}`}>{school.name}</Link>{' '}
            <span className="hint">
              {t('superAdmin.schoolCounts', {
                users: counts.users,
                classes: counts.classes,
                students: counts.students,
              })}
              {ownerEmail === null
                ? null
                : ` · ${t('nameSchool.startedBy', { email: ownerEmail })}`}
            </span>
            {closed ? (
              <span className="badge" data-testid="school-closed">
                {t('superAdmin.filterClosed')}
              </span>
            ) : null}
            {sample === null ? null : (
              <span className="badge sample-label" data-testid="sample-label">
                {superAdminSampleLabel(sample, locale, timeZone)}
              </span>
            )}
          </li>
        ))}
      </ul>
      <section className="card stack" aria-labelledby="new-school-heading">
        <h2 id="new-school-heading">{t('superAdmin.newSchool')}</h2>
        <SchoolDetailsForm locale={locale} />
      </section>
    </section>
  );
}
