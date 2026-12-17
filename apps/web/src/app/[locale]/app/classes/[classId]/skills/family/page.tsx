import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { familyCardIn, type ClassId, type JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { FamilyCardItem } from '../../../../../../../components/family-card-view.tsx';
import {
  DraftFamilyCardForm,
  FamilyCardForm,
} from '../../../../../../../components/family-card-forms.tsx';
import { JobProgress } from '../../../../../../../components/job-progress.tsx';
import { PrepRefresher } from '../../../../../../../components/prep-forms.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const one = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : '';

/** What the page says after a button: saved, shared, stopped or translating. */
const doneKeys = {
  save: 'skills.familyCardSaved',
  share: 'skills.familyCardSharedDone',
  stop: 'skills.familyCardStoppedDone',
} as const;

/**
 * TeacherHubPro 2.0: one standard's family card. Waits for the AI's draft, then shows it as a
 * form beside a preview of what families see. Families see nothing until the teacher shares it.
 */
export default async function FamilyCardPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const query = await props.searchParams;
  const standard = one(query.standard);
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const found = await app.getFamilyCard.execute({
    actor: user,
    classId: classId as ClassId,
    standard,
  });
  if (!found.ok) notFound();
  const { cls, card, languages } = found.value;
  const skillsHref = `/${locale}/app/classes/${cls.id}/skills`;
  const pageHref = `${skillsHref}/family?standard=${encodeURIComponent(standard)}`;
  const ref = { locale, classId: cls.id, standard };
  const jobId = one(query.job);
  const job =
    jobId === '' ? null : await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  const waiting = job?.ok === true && job.value.status !== 'completed';
  const done = one(query.done);
  const doneKey = done in doneKeys ? doneKeys[done as keyof typeof doneKeys] : null;
  const sharedAt = card?.sharedAt ?? null;
  const sharedOn =
    sharedAt === null
      ? null
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeZone: await teacherTimeZone(),
        }).format(sharedAt);

  return (
    <section className="stack">
      <p>
        <Link href={`${skillsHref}#skill-${encodeURIComponent(standard)}`}>
          ← {t('skills.familyCardBack')}
        </Link>
      </p>
      <header className="page-hero card family-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.familyCardEyebrow')}</p>
          <h1>{t('skills.familyCardTitle')}</h1>
          <p>
            <span className="standard-chip">{found.value.standard.code}</span>
            {found.value.standard.description === null ? null : (
              <span className="hint standard-description"> {found.value.standard.description}</span>
            )}
          </p>
          <p className="muted">{cls.name}</p>
        </div>
        {card === null ? null : (
          <p
            className={`family-status ${sharedOn === null ? '' : 'is-shared'}`}
            data-testid="family-card-status"
          >
            {sharedOn === null ? t('skills.familyCardNotShared') : t('skills.familyCardShared')}
          </p>
        )}
      </header>
      {waiting ? (
        <JobProgress
          locale={locale}
          jobId={job.value.id}
          doneHref={pageHref}
          retryHref={skillsHref}
          labels={{
            working: t('skills.familyCardWorking'),
            failed: t('drafts.failed'),
            tryAgain: t('drafts.tryAgain'),
            open: t('skills.familyCardTitle'),
          }}
        />
      ) : card === null ? (
        <section className="card stack">
          <p className="hint ai-hint">{t('skills.familyCardHint')}</p>
          <DraftFamilyCardForm {...ref} label={t('skills.familyCardDraft')} />
        </section>
      ) : (
        <>
          {doneKey === null ? null : (
            <p className="notice" role="status">
              {t(doneKey)}
            </p>
          )}
          <p className="notice">
            {sharedOn === null
              ? t('skills.familyCardDraftNote')
              : t('skills.familyCardSharedOn', { date: sharedOn })}
          </p>
          <p className="hint">{t('skills.familyCardIntro')}</p>
          <div className="family-card-layout">
            <FamilyCardForm
              {...ref}
              card={card}
              languages={languages}
              refresher={<PrepRefresher />}
            />
            <aside className="stack family-preview" aria-labelledby="family-preview-heading">
              <h2 id="family-preview-heading">{t('skills.familyCardPreview')}</h2>
              <FamilyCardItem
                locale={locale}
                view={familyCardIn(card, card.language)}
                progress={null}
              />
              <div className="card stack family-redraft">
                <p className="hint">{t('skills.familyCardRedraftHint')}</p>
                <DraftFamilyCardForm {...ref} label={t('skills.familyCardRedraft')} />
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
