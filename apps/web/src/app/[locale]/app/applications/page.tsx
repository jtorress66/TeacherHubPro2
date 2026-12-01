import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { AdmissionSettingsForm } from '../../../../components/admission-forms.tsx';
import { CopyLink } from '../../../../components/assignment-tools.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { newApplicationLinkAction } from '../../../_lib/admission-actions.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('admissions.title') };
}

/**
 * Online applications, for whoever runs the school only: the settings and the public link, and
 * the applications families sent, newest first.
 */
export default async function ApplicationsPage(
  props: LocaleParams & { readonly searchParams: Promise<{ renewed?: string; deleted?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const setup = await app.getAdmissionSetup.execute({ actor: user });
  const list = await app.listApplications.execute({ actor: user });
  if (!setup.ok || !list.ok) notFound();
  const settings = setup.value;
  const { renewed, deleted } = await props.searchParams;
  const link = settings === null ? null : `${app.appUrl}/${locale}/apply/${settings.code}`;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  return (
    <section className="stack">
      <h1>{t('admissions.title')}</h1>
      <p>{t('admissions.intro')}</p>

      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('admissions.deleted')}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="admission-setup-heading">
        <h2 id="admission-setup-heading">{t('admissions.setupHeading')}</h2>
        {renewed === '1' ? (
          <p role="status" className="notice">
            {t('admissions.linkRenewed')}
          </p>
        ) : null}
        {link === null ? null : (
          <div className="stack">
            <p>
              <strong>{t('admissions.linkLabel')}</strong>
            </p>
            <p className="application-link">
              <code data-testid="application-link">{link}</code>
            </p>
            <CopyLink locale={locale} url={link} />
            <p className="hint">
              {settings?.enabled === true ? t('admissions.linkHint') : t('admissions.linkOff')}
            </p>
            <form action={newApplicationLinkAction}>
              <input type="hidden" name="locale" value={locale} />
              <button type="submit" className="button secondary">
                {t('admissions.newLink')}
              </button>{' '}
              <span className="hint">{t('admissions.newLinkHint')}</span>
            </form>
          </div>
        )}
        <AdmissionSettingsForm locale={locale} settings={settings} />
      </section>

      <section className="stack" aria-labelledby="applications-heading">
        <h2 id="applications-heading">{t('admissions.listHeading')}</h2>
        {list.value.length === 0 ? (
          <p className="muted">{t('admissions.noApplications')}</p>
        ) : (
          <ul className="list" aria-label={t('admissions.listHeading')}>
            {list.value.map((application) => {
              const guardian = application.guardians[0];
              const name =
                guardian === undefined ? '' : `${guardian.firstName} ${guardian.lastName}`;
              return (
                <li key={application.id} data-testid="application">
                  <Link
                    href={`/${locale}/app/applications/${application.id}`}
                    aria-label={t('admissions.openLabel', { name })}
                  >
                    {name}
                  </Link>{' '}
                  <span className={`badge ${application.status === 'new' ? 'priority-high' : ''}`}>
                    {t(`admissions.status_${application.status}`)}
                  </span>
                  {application.enrolledAt === null ? null : (
                    <>
                      {' '}
                      <span className="badge">{t('admissions.enrolledBadge')}</span>
                    </>
                  )}
                  <br />
                  <span className="hint">
                    {t('admissions.sentOn', { date: day.format(application.submittedAt) })} ·{' '}
                    {t('admissions.studentsCount', { count: application.students.length })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
