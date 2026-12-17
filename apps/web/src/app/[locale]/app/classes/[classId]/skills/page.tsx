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
import { SupportPlanCard } from '../../../../../../components/support-plan-card.tsx';
import { DraftSupportPlanForm } from '../../../../../../components/support-plan-forms.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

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
  const saved = (await props.searchParams).plan === 'saved';
  const studentHref = (id: string) => `/${locale}/app/classes/${cls.id}/students/${id}#skills`;

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${cls.id}`}>← {cls.name}</Link>
      </p>
      <h1>{t('skills.classTitle', { name: cls.name })}</h1>
      {saved ? (
        <p className="notice" role="status">
          {t('skills.planSaved')}
        </p>
      ) : null}
      <p className="hint">{t('skills.intro', { count: recentSkillQuestions })}</p>
      <SkillBarLegend locale={locale} />
      {skills.length === 0 ? (
        <p className="muted">{t('skills.empty')}</p>
      ) : (
        skills.map((skill) => (
          <section
            key={skill.standard.code}
            className="card stack"
            aria-label={skill.standard.code}
            data-testid="class-skill"
          >
            <h2>
              <span className="standard-code">{skill.standard.code}</span>
              {skill.standard.description === null ? null : (
                <span className="hint standard-description"> {skill.standard.description}</span>
              )}
            </h2>
            <SkillBar locale={locale} skill={skill} />
            <p className="muted">
              {t('skills.basedOn', {
                questions: skill.questions,
                assignments: skill.assignments,
              })}
            </p>
            <dl className="skill-groups">
              {skillLevels.map((level) => (
                <div key={level} data-testid={`group-${level}`}>
                  <dt>
                    <span className={`skill-swatch skill-${level}`} aria-hidden="true" />
                    {t(`skills.group_${level}`)} ({skill.counts[level]})
                  </dt>
                  <dd>
                    {skill.groups[level].length === 0 ? (
                      <span className="muted">{t('skills.groupEmpty')}</span>
                    ) : (
                      skill.groups[level].map((member, index) => (
                        <span key={member.studentId}>
                          {index === 0 ? null : ' · '}
                          <Link href={studentHref(member.studentId)}>{member.name}</Link>
                          {member.percent === null
                            ? null
                            : ` ${formatPercent(member.percent, locale)}`}
                        </span>
                      ))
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
              <p className="hint">{t('skills.planDraftHint')}</p>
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
    </section>
  );
}
