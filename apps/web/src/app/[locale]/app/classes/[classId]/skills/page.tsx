import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  isSupportLevel,
  recentSkillQuestions,
  skillLevels,
  supportLevels,
  type ClassId,
} from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { SkillBar, SkillBarLegend } from '../../../../../../components/skill-bar.tsx';
import { SkillPathsPanel } from '../../../../../../components/skill-paths-panel.tsx';
import { SupportPlanCard } from '../../../../../../components/support-plan-card.tsx';
import { DraftSupportPlanForm } from '../../../../../../components/support-plan-forms.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { classSkillSummary } from '../../../../../../server/class-skill-summary.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

/** "Ana Zayas" → "AZ". */
const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter((part) => part !== '')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * TeacherHubPro 2.0 Classroom Intelligence: every standard the class tests, its students in
 * targeted support, reinforcement and enrichment (and those without enough evidence yet), with
 * the evidence behind each. Fixed rules on confirmed grades; no AI. Each group can get an AI
 * support plan, which the teacher edits and approves; approved plans show under their standard.
 */
export default async function ClassSkillsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const found = await getAppContainer().getClassSkills.execute({
    actor: user,
    classId: classId as ClassId,
  });
  if (!found.ok) notFound();
  const { cls, skills } = found.value;
  const timeZone = await teacherTimeZone();
  const plans = await getAppContainer().listSupportPlans.execute({
    actor: user,
    classId: cls.id,
    timeZone,
  });
  const planList = plans.ok ? plans.value : [];
  const suggestions = await getAppContainer().suggestSkillPaths.execute({
    actor: user,
    classId: cls.id,
  });
  const pathRows = suggestions.ok ? suggestions.value.rows : [];
  const saved = (await props.searchParams).plan === 'saved';
  const summary = classSkillSummary(skills, planList);
  const studentHref = (id: string) => `/${locale}/app/classes/${cls.id}/students/${id}#skills`;

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${cls.id}`}>← {cls.name}</Link>
      </p>
      <header className="page-hero card">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.intelligenceTitle')}</p>
          <h1>{t('skills.classTitle', { name: cls.name })}</h1>
          <p className="hint">{t('skills.intro', { count: recentSkillQuestions })}</p>
          <p>
            <a className="pill-link" href="#skill-paths">
              {t('skills.pathsTitle')} ↓
            </a>
          </p>
        </div>
        <dl className="profile-stats" aria-label={t('skills.classTitle', { name: cls.name })}>
          {[
            {
              key: 'standards',
              label: t('skills.statStandards'),
              value: summary.standards,
              tone: '',
            },
            {
              key: 'reteach',
              label: t('skills.statNeedReteach'),
              value: summary.needReteach,
              tone: summary.needReteach > 0 ? 'skill-reteach' : '',
            },
            {
              key: 'plans',
              label: t('skills.statPlans'),
              value: summary.plans,
              tone: summary.plans > 0 ? 'skill-demonstrated' : '',
            },
            {
              key: 'reviews',
              label: t('skills.statReviewsDue'),
              value: summary.reviewsDue,
              tone: summary.reviewsDue > 0 ? 'skill-practice' : '',
            },
          ].map((stat) => (
            <div
              key={stat.key}
              className={`profile-stat ${stat.tone}`}
              data-testid={`class-stat-${stat.key}`}
            >
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </header>
      {saved ? (
        <p className="notice" role="status">
          {t('skills.planSaved')}
        </p>
      ) : null}
      <SkillBarLegend locale={locale} />
      {skills.length === 0 ? (
        <p className="muted">{t('skills.empty')}</p>
      ) : (
        skills.map((skill) => (
          <section
            key={skill.standard.code}
            className="card stack class-skill"
            aria-label={skill.standard.code}
            data-testid="class-skill"
          >
            <div className="class-skill-head">
              <h2>
                <span className="standard-chip">{skill.standard.code}</span>
                {skill.standard.description === null ? null : (
                  <span className="hint standard-description"> {skill.standard.description}</span>
                )}
              </h2>
              <p className="muted class-skill-evidence">
                {t('skills.basedOn', {
                  questions: skill.questions,
                  assignments: skill.assignments,
                })}
              </p>
            </div>
            <SkillBar locale={locale} skill={skill} />
            <dl className="skill-groups">
              {skillLevels.map((level) => (
                <div
                  key={level}
                  className={`skill-group skill-${level}`}
                  data-testid={`group-${level}`}
                >
                  <dt>
                    <span className="skill-swatch" aria-hidden="true" />
                    {t(`skills.group_${level}`)}
                    <span className="count-pill">{skill.counts[level]}</span>
                  </dt>
                  <dd>
                    {skill.groups[level].length === 0 ? (
                      <span className="muted">{t('skills.groupEmpty')}</span>
                    ) : (
                      <ul className="member-chips">
                        {skill.groups[level].map((member) => (
                          <li key={member.studentId} className="member-chip">
                            <span className="member-initials" aria-hidden="true">
                              {initialsOf(member.name)}
                            </span>
                            <Link href={studentHref(member.studentId)}>{member.name}</Link>
                            {member.percent === null ? null : (
                              <span className="member-percent">
                                {formatPercent(member.percent, locale)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {isSupportLevel(level) && skill.groups[level].length > 0 ? (
                      <DraftSupportPlanForm
                        locale={locale}
                        classId={cls.id}
                        standard={skill.standard.code}
                        level={level}
                      />
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
            {supportLevels.some((level) => skill.groups[level].length > 0) ? (
              <p className="hint ai-hint">{t('skills.planDraftHint')}</p>
            ) : null}
            {planList.some(({ plan }) => plan.standard === skill.standard.code) ? (
              <section className="stack" aria-label={t('skills.plansTitle')}>
                <h3>{t('skills.plansTitle')}</h3>
                {planList
                  .filter(({ plan }) => plan.standard === skill.standard.code)
                  .map((view) => (
                    <SupportPlanCard
                      key={view.plan.id}
                      locale={locale}
                      view={view}
                      cls={cls}
                      timeZone={timeZone}
                    />
                  ))}
              </section>
            ) : null}
          </section>
        ))
      )}
      <SkillPathsPanel
        locale={locale}
        classId={cls.id}
        subject={cls.subject}
        grade={cls.grade}
        rows={pathRows}
      />
    </section>
  );
}
