import type { Metadata } from 'next';
import Link from 'next/link';
import { gradeLevels, type AssistantSubject } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { OwnStandardsForm } from '../../../../../components/own-standards-form.tsx';
import { StandardsTabs } from '../../../../../components/standards-tabs.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { coveredBy } from '../../../../../server/own-standards-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { removeOwnStandardsAction } from '../../../../_lib/own-standards-actions.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<{
    subject?: string;
    grade?: string;
    saved?: string;
    removed?: string;
  }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('ownStandards.title') };
}

/**
 * The school's own standards: everyone in the school looks codes up; its admins and account owner
 * add, replace and remove the list.
 */
export default async function OwnStandardsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  const { list, canManage, confirmedBy } = await getAppContainer().getSchoolStandards.execute({
    actor: user,
  });
  const search = await props.searchParams;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  const covered = coveredBy(list?.standards ?? []);
  const subjects = Object.keys(covered) as AssistantSubject[];
  const subject = subjects.find((s) => s === search.subject) ?? subjects[0];
  const grades = subject === undefined ? [] : (covered[subject] ?? []);
  const grade = grades.find((g) => g === search.grade) ?? grades[0];
  const shown = (list?.standards ?? []).filter(
    (s) => s.subject === subject && grade !== undefined && s.grades.includes(grade),
  );
  const allGrades = gradeLevels.filter((g) => Object.values(covered).some((c) => c.includes(g)));

  return (
    <section className="stack">
      <StandardsTabs
        locale={locale}
        current="own"
        ownName={list?.name ?? null}
        canManage={canManage}
      />
      <h1>{list?.name ?? t('ownStandards.title')}</h1>
      {search.saved === '1' && list !== null ? (
        <p role="status" className="notice">
          {t('ownStandards.saved')}{' '}
          {canManage && school.standardsList !== 'own' ? (
            <Link href={`/${locale}/app/settings`}>{t('ownStandards.makeMain')}</Link>
          ) : null}
        </p>
      ) : null}
      {search.removed === '1' && list === null ? (
        <p role="status" className="notice">
          {t('ownStandards.removed')}
        </p>
      ) : null}
      {list === null ? (
        <>
          <p>{t('ownStandards.intro')}</p>
          {canManage ? null : (
            <p className="muted">
              {t('ownStandards.empty')} {t('ownStandards.readOnly')}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="muted">
            {t('ownStandards.count', { count: list.standards.length })} ·{' '}
            {confirmedBy === null
              ? t('ownStandards.confirmedOn', { date: day.format(list.confirmedAt) })
              : t('ownStandards.confirmedBy', {
                  name: confirmedBy,
                  date: day.format(list.confirmedAt),
                })}
          </p>
          <form method="get" className="field-row">
            <div className="field">
              <label htmlFor="subject">{t('standards.subject')}</label>
              <select id="subject" name="subject" defaultValue={subject}>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {t(`assistant.subject_${s}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="grade">{t('standards.grade')}</label>
              <select id="grade" name="grade" defaultValue={grade}>
                {allGrades.map((g) => (
                  <option key={g} value={g}>
                    {g === 'K' ? t('drafts.grade_K') : g}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="button">
              {t('standards.show')}
            </button>
          </form>
          <dl className="standards-list" data-testid="standards-list">
            {shown.map((standard) => (
              <div key={standard.code}>
                <dt>
                  <code>{standard.code}</code>
                  {standard.category === null
                    ? null
                    : ` · ${t(`planner.domain_${standard.category}`)}`}
                </dt>
                <dd>{standard.description}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {!canManage ? null : list === null ? (
        <OwnStandardsForm locale={locale} name="" replacing={false} />
      ) : (
        <>
          <details className="plan-extra">
            <summary>{t('ownStandards.replace')}</summary>
            <OwnStandardsForm locale={locale} name={list.name} replacing />
          </details>
          <details className="plan-extra">
            <summary>{t('ownStandards.remove')}</summary>
            <form action={removeOwnStandardsAction} className="stack">
              <input type="hidden" name="locale" value={locale} />
              <p>{t('ownStandards.removeNote')}</p>
              <div>
                <button type="submit" className="button secondary">
                  {t('ownStandards.removeConfirm')}
                </button>
              </div>
            </form>
          </details>
        </>
      )}
    </section>
  );
}
