import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ApplicationId, Guardian } from '@thp/domain';
import { createTranslator, type Translate } from '@thp/i18n';
import { ApplicationStatusForm, EnrollForm } from '../../../../../components/admission-forms.tsx';
import { deleteApplicationAction } from '../../../../_lib/admission-actions.ts';
import { formatDay } from '../../../../../components/school-news.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; applicationId: string }>;
  readonly searchParams: Promise<{ enrolled?: string }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('admissions.title') };
}

/** One row of a definition list, left out when the family left it blank. */
function Row({ label, value }: { readonly label: string; readonly value: string | null }) {
  if (value === null || value === '') return null;
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

function GuardianDetails({ guardian, t }: { readonly guardian: Guardian; readonly t: Translate }) {
  return (
    <dl className="details">
      <Row
        label={t('admissions.col_guardian')}
        value={[guardian.firstName, guardian.middleName, guardian.lastName]
          .filter(Boolean)
          .join(' ')}
      />
      <Row label={t('admissions.email')} value={guardian.email} />
      <Row label={t('admissions.cellPhone')} value={guardian.cellPhone} />
      <Row label={t('admissions.workPhone')} value={guardian.workPhone} />
    </dl>
  );
}

/** Everything a family sent, and the school's status and notes. Whoever runs the school only. */
export default async function ApplicationPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const { applicationId } = await props.params;
  const found = await getAppContainer().getApplication.execute({
    actor: user,
    applicationId: applicationId as ApplicationId,
  });
  if (!found.ok) notFound();
  const application = found.value;
  const [first, second] = application.guardians;
  const name = first === undefined ? '' : `${first.firstName} ${first.lastName}`;
  const sentOn = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const home = application.address;
  const { enrolled } = await props.searchParams;
  const classes =
    application.status === 'accepted' && application.enrolledAt === null
      ? await getAppContainer().listEnrollmentClasses.execute({ actor: user })
      : null;
  const childName = (child: { firstName: string; lastName: string }) =>
    `${child.firstName} ${child.lastName}`;

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/applications`}>{t('admissions.back')}</Link>
      </p>
      <h1>{t('admissions.detailTitle', { name })}</h1>
      <p className="hint">
        {t('admissions.sentOn', { date: sentOn.format(application.submittedAt) })}
      </p>

      <section className="card stack" aria-labelledby="status-heading">
        <h2 id="status-heading">{t('admissions.col_status')}</h2>
        <ApplicationStatusForm
          locale={locale}
          applicationId={application.id}
          status={application.status}
          staffNotes={application.staffNotes}
        />
      </section>

      <section className="card stack" aria-labelledby="enroll-heading">
        <h2 id="enroll-heading">{t('admissions.enrollHeading')}</h2>
        {enrolled === '1' && application.enrolledAt !== null ? (
          <p role="status" className="notice">
            {t('admissions.enrolledOn', { date: sentOn.format(application.enrolledAt) })}
          </p>
        ) : application.enrolledAt !== null ? (
          <p>{t('admissions.enrolledOn', { date: sentOn.format(application.enrolledAt) })}</p>
        ) : null}
        {application.enrolledAt !== null ? (
          <p className="hint">{t('admissions.enrolledPickup')}</p>
        ) : classes?.ok === true ? (
          <EnrollForm
            locale={locale}
            applicationId={application.id}
            applicants={application.students.map(childName)}
            classes={classes.value.map((c) => ({ id: c.id, name: c.name }))}
          />
        ) : (
          <p className="hint">{t('admissions.enrollNeedsAccepted')}</p>
        )}
      </section>

      <section className="stack" aria-labelledby="students-heading">
        <h2 id="students-heading">{t('admissions.studentsHeading')}</h2>
        {application.students.map((student, index) => (
          <section key={index} className="card stack" data-testid="applicant">
            <h3>
              {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
            </h3>
            <dl className="details">
              <Row label={t('admissions.birthdate')} value={formatDay(student.birthdate, locale)} />
              <Row
                label={t('admissions.genderLabel')}
                value={
                  student.gender === 'unspecified' ? null : t(`admissions.gender_${student.gender}`)
                }
              />
              <Row label={t('admissions.grade')} value={t(`admissions.grade_${student.grade}`)} />
              <Row label={t('admissions.schoolYear')} value={student.schoolYear} />
              <Row label={t('admissions.currentSchool')} value={student.currentSchool} />
              <Row label={t('admissions.interests')} value={student.interests} />
            </dl>
          </section>
        ))}
      </section>

      <section className="card stack" aria-labelledby="guardians-heading">
        <h2 id="guardians-heading">{t('admissions.guardian1Heading')}</h2>
        {first === undefined ? null : <GuardianDetails guardian={first} t={t} />}
        {second === undefined ? null : (
          <>
            <h3>{t('admissions.guardian2Heading')}</h3>
            <GuardianDetails guardian={second} t={t} />
          </>
        )}
        <h3>{t('admissions.addressHeading')}</h3>
        <p>
          {home.street}
          <br />
          {home.city}, {home.region} {home.postalCode}
          <br />
          {home.country}
          <br />
          {t('admissions.homePhone')}: {home.homePhone}
        </p>
      </section>

      <section className="card stack" aria-labelledby="more-heading">
        <h2 id="more-heading">{t('admissions.notes')}</h2>
        <dl className="details">
          <Row
            label={t('admissions.heardFrom')}
            value={
              application.heardFrom === null ? null : t(`admissions.heard_${application.heardFrom}`)
            }
          />
          <Row label={t('admissions.heardDetails')} value={application.heardDetails} />
        </dl>
        {application.notes === null ? null : (
          <p className="announcement-body">{application.notes}</p>
        )}
      </section>

      <form action={deleteApplicationAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="applicationId" value={application.id} />
        <p className="hint">{t('admissions.retention')}</p>
        <button
          type="submit"
          className="button danger"
          aria-label={t('admissions.deleteLabel', { name })}
        >
          {t('admissions.deleteApplication')}
        </button>
      </form>
    </section>
  );
}
