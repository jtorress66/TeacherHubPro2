import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import type { AdminShare } from '@thp/application';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';
import { moderateShareAction } from '../../../../_lib/library-actions.ts';
import { LibraryButton, ModerateWithNote } from '../../../../../components/library-forms.tsx';
import {
  SharedPreview,
  SharedStatus,
  sharedFacts,
} from '../../../../../components/library-view.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const doneKeys = {
  approve: 'skills.libraryAdminDone_approve',
  decline: 'skills.libraryAdminDone_decline',
  hide: 'skills.libraryAdminDone_hide',
  restore: 'skills.libraryAdminDone_restore',
  dismiss: 'skills.libraryAdminDone_dismiss',
} as const;

const isDone = (value: unknown): value is keyof typeof doneKeys =>
  typeof value === 'string' && value in doneKeys;

/**
 * Super admin: shares for every teacher waiting for review, teachers' reports, and every
 * school's shares (with the school and the author's full name; the super admin sees everything).
 */
export default async function AdminLibraryPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getAdminLibrary.execute({ actor: user });
  if (!found.ok) notFound();
  const { pending, reports, all } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  return (
    <section className="stack library-page">
      <h1>{t('skills.libraryNav')}</h1>
      <SuperAdminNav locale={locale} />
      <p>{t('skills.libraryAdminIntro')}</p>
      {isDone(query.done) ? (
        <p className="notice" role="status">
          {t(doneKeys[query.done])}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="library-pending-heading">
        <h2 id="library-pending-heading">
          {t('skills.libraryAdminPending', { count: String(pending.length) })}
        </h2>
        {pending.length === 0 ? (
          <p className="muted">{t('skills.libraryAdminPendingNone')}</p>
        ) : (
          <ul className="stack library-admin-list" data-testid="library-admin-pending">
            {pending.map((share) => (
              <AdminShareRow key={share.resource.id} locale={locale} share={share} t={t}>
                <div className="library-admin-actions">
                  <LibraryButton
                    action={moderateShareAction}
                    values={{ locale, shareId: share.resource.id, action: 'approve' }}
                    label={t('skills.libraryAdminApprove')}
                  />
                  <ModerateWithNote
                    locale={locale}
                    shareId={share.resource.id}
                    action="decline"
                    label={t('skills.libraryAdminDecline')}
                    noteLabel={t('skills.libraryAdminDeclineNote')}
                  />
                </div>
              </AdminShareRow>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="library-reports-heading">
        <h2 id="library-reports-heading">
          {t('skills.libraryAdminReports', { count: String(reports.length) })}
        </h2>
        {reports.length === 0 ? (
          <p className="muted">{t('skills.libraryAdminReportsNone')}</p>
        ) : (
          <ul className="stack library-admin-list" data-testid="library-admin-reports">
            {reports.map(({ report, share }) => (
              <li key={report.id} className="library-admin-report">
                <p className="library-report-reason">
                  <strong>{t(`skills.libraryReportReason_${report.reason}`)}</strong>
                  {report.note === null ? null : <span> — {report.note}</span>}
                  <span className="hint"> · {day.format(report.createdAt)}</span>
                </p>
                {share === null ? (
                  <p className="muted">{t('skills.libraryAdminGone')}</p>
                ) : (
                  <ul className="stack">
                    <AdminShareRow locale={locale} share={share} t={t}>
                      <div className="library-admin-actions">
                        {share.resource.status === 'hidden' ? null : (
                          <ModerateWithNote
                            locale={locale}
                            shareId={share.resource.id}
                            action="hide"
                            label={t('skills.libraryAdminHide')}
                            noteLabel={t('skills.libraryAdminHideNote')}
                          />
                        )}
                        <LibraryButton
                          action={moderateShareAction}
                          values={{ locale, shareId: share.resource.id, action: 'dismiss' }}
                          label={t('skills.libraryAdminDismiss')}
                        />
                      </div>
                    </AdminShareRow>
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="library-all-heading">
        <h2 id="library-all-heading">
          {t('skills.libraryAdminAll', { count: String(all.length) })}
        </h2>
        {all.length === 0 ? (
          <p className="muted">{t('skills.libraryAdminAllNone')}</p>
        ) : (
          <ul className="stack library-admin-list" data-testid="library-admin-all">
            {all.map((share) => (
              <AdminShareRow key={share.resource.id} locale={locale} share={share} t={t}>
                <div className="library-admin-actions">
                  {share.resource.status === 'hidden' ? (
                    <LibraryButton
                      action={moderateShareAction}
                      values={{ locale, shareId: share.resource.id, action: 'restore' }}
                      label={t('skills.libraryAdminRestore')}
                    />
                  ) : share.resource.status === 'shared' ? (
                    <ModerateWithNote
                      locale={locale}
                      shareId={share.resource.id}
                      action="hide"
                      label={t('skills.libraryAdminHide')}
                      noteLabel={t('skills.libraryAdminHideNote')}
                    />
                  ) : null}
                </div>
              </AdminShareRow>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

function AdminShareRow(props: {
  readonly locale: Locale;
  readonly share: AdminShare;
  readonly t: Translate;
  readonly children: ReactNode;
}) {
  const { share, t } = props;
  const { resource } = share;
  return (
    <li className="library-admin-row">
      <div className="library-mine-head">
        <div>
          <p className={`library-kind library-kind-label-${resource.content.kind}`}>
            {t(`skills.libraryKind_${resource.content.kind}`)} ·{' '}
            {t(`skills.libraryAudience_${resource.audience}`)}
          </p>
          <h3 lang={resource.language}>{resource.title}</h3>
          <p className="library-facts">
            {[
              t('skills.libraryAdminSchool', { name: share.schoolName || resource.schoolId }),
              t('skills.libraryBy', { name: resource.authorName }),
              ...sharedFacts(resource, t),
              t('skills.libraryCopies', { count: String(resource.copies) }),
            ].join(' · ')}
          </p>
        </div>
        <SharedStatus resource={resource} t={t} />
      </div>
      {resource.summary === null ? null : <p lang={resource.language}>{resource.summary}</p>}
      {resource.reviewNote === null ? null : (
        <p className="library-review-note">
          {t('skills.libraryReviewNote', { note: resource.reviewNote })}
        </p>
      )}
      <details className="library-admin-content">
        <summary>{t('skills.libraryAdminShowContent')}</summary>
        <SharedPreview resource={resource} t={t} />
      </details>
      {props.children}
    </li>
  );
}
