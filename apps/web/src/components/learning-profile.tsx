import Link from 'next/link';
import type { LearningProfileView } from '@thp/application';
import type { StudentSkill } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { PracticePaths, type PracticePath } from './learning/practice-paths.tsx';
import { formatRate } from '../server/attendance-display.ts';
import { formatPercent } from '../server/gradebook-display.ts';
import { PrintButton } from './browser-helpers.tsx';
import { SkillMap } from './skill-map.tsx';
import { StudentSkills } from './student-skills.tsx';
import { ShareSupportsForm } from './share-supports-form.tsx';
import { SupportsForm } from './supports-form.tsx';

const initials = (first: string, last: string): string =>
  `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();

function SkillChips(props: {
  readonly locale: Locale;
  readonly skills: readonly StudentSkill[];
  readonly label: string;
  readonly empty: string;
}) {
  const t = createTranslator(props.locale);
  return props.skills.length === 0 ? (
    <p className="muted">{props.empty}</p>
  ) : (
    <ul className="profile-skills" aria-label={props.label}>
      {props.skills.map((skill) => (
        <li key={skill.standard.code} className={`profile-skill skill-${skill.level}`}>
          <span className="profile-skill-head">
            <span className="standard-code">{skill.standard.code}</span>
            <span className="profile-skill-percent">
              {skill.percent === null
                ? '—'
                : t('skills.followUpPercent', { percent: skill.percent })}
            </span>
          </span>
          <span className="profile-meter" aria-hidden="true">
            <span style={{ width: `${String(skill.percent ?? 0)}%` }} />
          </span>
          {skill.standard.description === null ? null : (
            <span className="hint profile-skill-description">{skill.standard.description}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * TeacherHubPro 2.0: a student's learning profile, for their teacher and school admins. Built
 * from confirmed results and what the teacher enters; nothing estimated, no AI.
 */
export function LearningProfile(props: {
  readonly locale: Locale;
  readonly view: LearningProfileView;
  readonly stats: {
    readonly average: number | null;
    readonly letter: string | null;
    readonly attendanceRate: number | null;
    readonly missing: number;
  };
  readonly editHref: string;
  readonly saved: boolean;
  /** Just saved: the family sees the supports now, or no longer does. */
  readonly sharing: 'shared' | 'unshared' | null;
  readonly practice: readonly PracticePath[];
}) {
  const { locale, view, stats } = props;
  const { student, cls, profile } = view;
  const t = createTranslator(locale);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const chips = [
    {
      key: 'demonstrated',
      label: t('skills.profileDemonstrated'),
      value: String(profile.counts.demonstrated),
      tone: 'skill-demonstrated',
    },
    {
      key: 'progress',
      label: t('skills.profileInProgress'),
      value: String(profile.counts.inProgress),
      tone: 'skill-practice',
    },
    {
      key: 'average',
      label: t('skills.profileAverage'),
      value:
        stats.average === null
          ? '—'
          : `${formatPercent(stats.average, locale)}${stats.letter === null ? '' : ` (${stats.letter})`}`,
      tone: '',
    },
    {
      key: 'attendance',
      label: t('skills.profileAttendance'),
      value: formatRate(stats.attendanceRate, locale),
      tone: '',
    },
    {
      key: 'missing',
      label: t('skills.profileMissing'),
      value: String(stats.missing),
      tone: stats.missing > 0 ? 'skill-reteach' : '',
    },
  ];
  return (
    <div className="profile stack" id="profile">
      <header className="profile-hero card">
        <span className="profile-avatar" aria-hidden="true">
          {initials(student.firstName, student.lastName)}
        </span>
        <div className="profile-hero-text">
          <p className="profile-eyebrow">{t('skills.profileTitle')}</p>
          <h1>
            {student.firstName} {student.lastName}
          </h1>
          <p className="muted">
            {cls.name} · <Link href={props.editHref}>{t('student360.edit')}</Link>
          </p>
        </div>
        <div className="profile-hero-actions">
          <PrintButton locale={locale} label={t('skills.profilePrint')} />
        </div>
        <dl className="profile-stats" aria-label={t('skills.profileTitle')}>
          {chips.map((chip) => (
            <div
              key={chip.key}
              className={`profile-stat ${chip.tone}`}
              data-testid={`stat-${chip.key}`}
            >
              <dt>{chip.label}</dt>
              <dd>{chip.value}</dd>
            </div>
          ))}
        </dl>
        <p className="hint profile-privacy">
          {t('skills.profileIntro')} {t('skills.profileStaffOnly')}
        </p>
      </header>

      <div className="profile-columns">
        <section className="card stack profile-card" aria-labelledby="strengths-heading">
          <h2 id="strengths-heading">{t('skills.profileStrengths')}</h2>
          <SkillChips
            locale={locale}
            skills={profile.strengths}
            label={t('skills.profileStrengths')}
            empty={t('skills.profileStrengthsEmpty')}
          />
        </section>
        <section className="card stack profile-card" aria-labelledby="working-heading">
          <h2 id="working-heading">{t('skills.profileWorkingOn')}</h2>
          <SkillChips
            locale={locale}
            skills={profile.workingOn}
            label={t('skills.profileWorkingOn')}
            empty={t('skills.profileWorkingOnEmpty')}
          />
        </section>
      </div>

      <SkillMap
        locale={locale}
        tiles={view.skills.map((skill) => ({
          code: skill.standard.code,
          description: skill.standard.description,
          level: skill.level,
          percent: skill.percent,
          questions: skill.questions,
          growth: (view.growth[skill.standard.code] ?? []).map((point) => ({
            title: point.title,
            percent: point.percent,
          })),
        }))}
      />

      <section className="card stack profile-card" aria-labelledby="plans-heading">
        <h2 id="plans-heading">{t('skills.profilePlans')}</h2>
        {view.plans.length === 0 ? (
          <p className="muted">{t('skills.profilePlansEmpty')}</p>
        ) : (
          <ol className="profile-plans" aria-label={t('skills.profilePlans')}>
            {view.plans.map((plan) => (
              <li
                key={plan.id}
                className={`profile-plan skill-${plan.level}`}
                data-testid="profile-plan"
              >
                <span className="profile-plan-head">
                  <span className="skill-swatch" aria-hidden="true" />
                  <strong>{t(`skills.group_${plan.level}`)}</strong>
                  <span className="standard-code">{plan.standard}</span>
                  <span className="hint">{day.format(plan.approvedAt)}</span>
                </span>
                <span className="profile-plan-scores">
                  <span className="profile-pill">
                    {t('skills.profileBefore')}{' '}
                    <strong>
                      {plan.before === null
                        ? '—'
                        : t('skills.followUpPercent', { percent: plan.before })}
                    </strong>
                  </span>
                  <span aria-hidden="true">→</span>
                  <span className="profile-pill">
                    {t('skills.profileAfter')}{' '}
                    <strong>
                      {plan.after === null
                        ? '—'
                        : t('skills.followUpPercent', { percent: plan.after })}
                    </strong>
                  </span>
                  <span className={`outcome-badge outcome-${plan.outcome ?? 'none'}`}>
                    {plan.outcome === null
                      ? t('skills.profileNoOutcome')
                      : t(`skills.outcome_${plan.outcome}`)}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <PracticePaths locale={locale} paths={props.practice} />

      <section id="supports" className="card stack profile-card" aria-labelledby="supports-heading">
        <h2 id="supports-heading">{t('skills.supportsTitle')}</h2>
        <p className="hint">{t('skills.supportsHint')}</p>
        {props.saved ? (
          <p className="notice" role="status">
            {t('skills.supportsSaved')}
          </p>
        ) : null}
        {student.accommodations === null ? null : (
          <p>
            <strong>{t('skills.supportsOther')}:</strong> {student.accommodations}
          </p>
        )}
        <SupportsForm
          locale={locale}
          classId={cls.id}
          studentId={student.id}
          supports={view.supports.supports}
          interests={view.supports.interests}
        />
      </section>

      <section
        id="family-supports"
        className="card stack profile-card no-print"
        aria-labelledby="family-supports-heading"
      >
        <div className="pattern-head">
          <h2 id="family-supports-heading">{t('familySupports.shareTitle')}</h2>
          <span className="chip" data-testid="family-supports-status">
            {view.supports.shared.length === 0
              ? t('familySupports.statusNot')
              : t('familySupports.statusShared', { count: view.supports.shared.length })}
          </span>
        </div>
        <p className="hint">
          {t('familySupports.shareIntro')} {t('familySupports.shareNever')}
        </p>
        {props.sharing === null ? null : (
          <p className="notice" role="status">
            {t(props.sharing === 'shared' ? 'familySupports.saved' : 'familySupports.stopped')}
          </p>
        )}
        {view.supports.supports.length === 0 ? (
          <p className="muted">{t('familySupports.shareNone')}</p>
        ) : (
          <ShareSupportsForm
            key={`${view.supports.supports.join()}|${view.supports.shared.join()}`}
            locale={locale}
            classId={cls.id}
            studentId={student.id}
            supports={view.supports.supports}
            shared={view.supports.shared}
          />
        )}
      </section>

      <StudentSkills locale={locale} classId={cls.id} skills={view.skills} />
    </div>
  );
}
