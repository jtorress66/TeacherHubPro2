import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  gradeLevels,
  isGradeLevel,
  isPrChoice,
  isPrSubject,
  prChoicesFor,
  prStandardsFor,
  prSubjects,
  stateListIds,
  stateLists,
  standardsFor,
  standardSubjects,
  type StateListId,
  type StandardsListId,
  type StandardSubject,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { StandardsTabs } from '../../../../components/standards-tabs.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<{ set?: string; subject?: string; grade?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const isSubject = (value: string | undefined): value is StandardSubject =>
  (standardSubjects as readonly (string | undefined)[]).includes(value);

function CommonCore({
  locale,
  search,
}: {
  readonly locale: Locale;
  readonly search: { subject?: string; grade?: string };
}) {
  const t = createTranslator(locale);
  const subject = isSubject(search.subject) ? search.subject : 'math';
  const grade = search.grade !== undefined && isGradeLevel(search.grade) ? search.grade : '4';
  const standards = standardsFor(subject, grade);
  return (
    <>
      <h1>{t('standards.title')}</h1>
      <p className="muted">{t('standards.intro')}</p>
      <form method="get" className="field-row">
        <input type="hidden" name="set" value="cc" />
        <div className="field">
          <label htmlFor="subject">{t('standards.subject')}</label>
          <select id="subject" name="subject" defaultValue={subject}>
            {standardSubjects.map((s) => (
              <option key={s} value={s}>
                {t(`drafts.subject_${s}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="grade">{t('standards.grade')}</label>
          <select id="grade" name="grade" defaultValue={grade}>
            {gradeLevels.map((g) => (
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
      {standards.length === 0 ? (
        <p className="muted">{t('standards.none')}</p>
      ) : (
        <dl className="standards-list" data-testid="standards-list">
          {standards.map((standard) => (
            <div key={standard.code}>
              <dt>
                <code>{standard.code}</code>
              </dt>
              <dd>{standard.description}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="muted small">{t('standards.source')}</p>
    </>
  );
}

function PuertoRico({
  locale,
  search,
}: {
  readonly locale: Locale;
  readonly search: { subject?: string; grade?: string };
}) {
  const t = createTranslator(locale);
  const subject =
    search.subject !== undefined && isPrSubject(search.subject) ? search.subject : 'english';
  const choices = prChoicesFor(subject);
  const grade =
    search.grade !== undefined && isPrChoice(search.grade) && choices.includes(search.grade)
      ? search.grade
      : (choices[0] ?? 'K');
  const standards = prStandardsFor(subject, grade);
  const label = (choice: string) =>
    choice === 'intermediate' || choice === 'high'
      ? t(`standards.level_${choice}`)
      : choice === 'K'
        ? t('drafts.grade_K')
        : choice;
  return (
    <>
      <h1>{t('standards.prTitle')}</h1>
      <p className="muted">{t('standards.prIntro')}</p>
      <form method="get" className="field-row">
        <input type="hidden" name="set" value="pr" />
        <div className="field">
          <label htmlFor="subject">{t('standards.subject')}</label>
          <select id="subject" name="subject" defaultValue={subject}>
            {prSubjects.map((s) => (
              <option key={s} value={s}>
                {t(`standards.pr_${s}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="grade">{t('standards.grade')}</label>
          <select id="grade" name="grade" defaultValue={grade}>
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {label(choice)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="button">
          {t('standards.show')}
        </button>
      </form>
      {standards.length === 0 ? (
        <p className="muted">{t('standards.prNone')}</p>
      ) : (
        <dl className="standards-list" data-testid="standards-list">
          {standards.map((standard) => (
            <div key={standard.code}>
              <dt>
                <code>{standard.code}</code>
                {standard.course === null ? null : ` · ${standard.course}`}
              </dt>
              <dd>{standard.description}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="muted small">{t('standards.prSource')}</p>
    </>
  );
}

const isStateList = (value: string | undefined): value is StateListId =>
  (stateListIds as readonly (string | undefined)[]).includes(value);

/** A state's own list: by grade up to grade 8, then by high school course. */
function StateStandards({
  locale,
  id,
  search,
}: {
  readonly locale: Locale;
  readonly id: StateListId;
  readonly search: { subject?: string; grade?: string };
}) {
  const t = createTranslator(locale);
  const { subjects, choicesFor, codesAt, courses } = stateLists[id];
  const subject = subjects.find((s) => s === search.subject) ?? subjects[0] ?? 'math';
  const choices = choicesFor(subject);
  const grade = choices.find((choice) => choice === search.grade) ?? choices[0] ?? 'K';
  const label = (choice: string) =>
    courses.find((course) => course.id === choice)?.name ??
    (choice === 'K' ? t('drafts.grade_K') : choice);
  return (
    <>
      <h1>{t(`standards.${id}Title`)}</h1>
      <p className="muted">{t(`standards.${id}Intro`)}</p>
      <form method="get" className="field-row">
        <input type="hidden" name="set" value={id} />
        <div className="field">
          <label htmlFor="subject">{t('standards.subject')}</label>
          {/* Its first choice follows the subject shown, so the browser never keeps an old one. */}
          <select id="subject" name="subject" defaultValue={subject} key={subject}>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {t(`assistant.subject_${s}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="grade">{t('planner.listGradeOrCourse')}</label>
          <select id="grade" name="grade" defaultValue={grade} key={`${subject}-${grade}`}>
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {label(choice)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="button">
          {t('standards.show')}
        </button>
      </form>
      <dl className="standards-list" data-testid="standards-list">
        {codesAt(subject, grade).map((standard) => (
          <div key={standard.code}>
            <dt>
              <code>{standard.code}</code>
            </dt>
            <dd>{standard.description}</dd>
          </div>
        ))}
      </dl>
      <p className="muted small">{t(`standards.${id}Source`)}</p>
    </>
  );
}

/** What each list's tab is called in the page's address. */
const tabOf = (set: string | undefined, main: StandardsListId) => {
  if (isStateList(set)) return set;
  if (set === 'pr') return 'puerto_rico';
  if (set === undefined && main !== 'own') return main;
  return 'common_core';
};

/** Standards codes to look up: the official lists, and a way to the school's own. */
export default async function StandardsPage(props: Props) {
  const locale = await localeFrom(props);
  const { user, school } = await requireUser(locale);
  const search = await props.searchParams;
  // A school that works with its own list starts there.
  if (search.set === undefined && school.standardsList === 'own') {
    redirect(`/${locale}/app/standards/own`);
  }
  const { list, canManage } = await getAppContainer().getSchoolStandards.execute({ actor: user });
  const current = tabOf(search.set, school.standardsList);

  return (
    <section className="stack">
      <StandardsTabs
        locale={locale}
        current={current}
        ownName={list?.name ?? null}
        canManage={canManage}
      />
      {current === 'puerto_rico' ? (
        <PuertoRico locale={locale} search={search} />
      ) : current === 'common_core' ? (
        <CommonCore locale={locale} search={search} />
      ) : (
        <StateStandards locale={locale} id={current} search={search} />
      )}
    </section>
  );
}
