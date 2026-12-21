'use client';

import Link from 'next/link';
import { useActionState, useState, type ChangeEvent } from 'react';
import {
  assistantSubjects,
  gradeLevels,
  skillPathLessons,
  type PathFocus,
  type PathStatus,
} from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import { requestSkillPathsAction, type LearningFormState } from '../app/_lib/learning-actions.ts';
import { FormAlert, Submit } from './forms.tsx';
import { Hidden, Select, type Option } from './form-fields.tsx';
import { prefill } from '../server/form-values.ts';
import { readySkillPaths, startsTicked } from '../server/skill-path-rows.ts';
import { focusTone } from './learning/path-focus.tsx';
import { StudentSupportsSwitch } from './support-areas-switch.tsx';

const initial: LearningFormState = {};
const option = (id: string, name: string): Option => ({ id, name });

export interface SkillPathPanelRow {
  readonly studentId: string;
  readonly name: string;
  readonly focus: {
    readonly focus: PathFocus;
    readonly standards: readonly { readonly code: string }[];
  } | null;
  readonly current: { readonly pathId: string; readonly status: PathStatus } | null;
}

const initialsOf = (name: string): string =>
  name
    .split(/\s+/u)
    .filter((part) => part !== '')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/**
 * TeacherHubPro 2.0: a suggested learning path for each student, from their confirmed levels.
 * The teacher ticks who gets one and the AI drafts them; nothing reaches a student until the
 * teacher reviews and assigns it.
 */
export function SkillPathsPanel(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly rows: readonly SkillPathPanelRow[];
  /** Learning differences preview: build in each student's own support areas. */
  readonly learningSupports?: boolean;
}) {
  const { locale, rows } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(requestSkillPathsAction, initial);
  const sent = prefill(state.values);
  const subject = assistantSubjects.find((s) => s === props.subject) ?? 'math';
  const grade = gradeLevels.find((g) => g === props.grade) ?? '4';
  const [ready, setReady] = useState(() => readySkillPaths(rows));
  // The count follows the ticks as the teacher changes them.
  const recount = (event: ChangeEvent<HTMLFormElement>) => {
    setReady(event.currentTarget.querySelectorAll('input[name="studentId"]:checked').length);
  };
  const suggested = rows.some((row) => row.focus !== null);
  return (
    <section
      id="skill-paths"
      className="card stack skill-paths"
      aria-labelledby="skill-paths-heading"
    >
      <div className="stack skill-paths-head">
        <p className="profile-eyebrow">TeacherHubPro 2.0</p>
        <h2 id="skill-paths-heading">{t('skills.pathsTitle')}</h2>
        <p className="hint">{t('skills.pathsIntro')}</p>
        <ul className="focus-legend" aria-label={t('skills.pathsSuggested')}>
          {(['reteach', 'practice', 'stretch'] as const).map((focus) => (
            <li key={focus} className={focusTone[focus]}>
              <span className="level-badge">
                <span className="skill-swatch" aria-hidden="true" />
                {t(`skills.focus_${focus}`)}
              </span>
              <span className="muted">{t(`skills.focusHint_${focus}`)}</span>
            </li>
          ))}
        </ul>
      </div>
      {suggested ? (
        <form
          action={action}
          className="stack"
          noValidate
          aria-label={t('skills.pathsTitle')}
          key={sent.key}
          onChange={recount}
        >
          <Hidden values={{ locale, classId: props.classId }} />
          <FormAlert message={state.errors?.form ?? state.errors?.studentId} />
          <ul className="skill-path-rows" aria-label={t('skills.pathsSuggested')}>
            {rows.map((row) => (
              <li
                key={row.studentId}
                className={`skill-path-row ${row.focus === null ? 'is-none' : focusTone[row.focus.focus]}`}
                data-testid="skill-path-row"
              >
                {row.focus === null ? (
                  <span className="skill-path-tick" aria-hidden="true" />
                ) : (
                  <input
                    type="checkbox"
                    className="skill-path-tick"
                    name="studentId"
                    value={row.studentId}
                    defaultChecked={startsTicked(row)}
                    aria-label={t('skills.pathsChoose', { name: row.name })}
                  />
                )}
                <span className="member-initials" aria-hidden="true">
                  {initialsOf(row.name)}
                </span>
                <span className="skill-path-name">{row.name}</span>
                {row.focus === null ? (
                  <span className="muted skill-path-none">{t('skills.pathsNone')}</span>
                ) : (
                  <span className="skill-path-focus">
                    <span className="level-badge">
                      <span className="skill-swatch" aria-hidden="true" />
                      {t(`skills.focus_${row.focus.focus}`)}
                    </span>
                    {row.focus.standards.map((standard) => (
                      <span key={standard.code} className="standard-chip">
                        {standard.code}
                      </span>
                    ))}
                  </span>
                )}
                {row.current === null ? null : (
                  <Link
                    className="pill-link"
                    href={`/${locale}/app/learning/${row.current.pathId}`}
                  >
                    {t(`skills.pathsOpen_${row.current.status === 'draft' ? 'draft' : 'assigned'}`)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="field-row">
            <Select
              id="skill-paths-subject"
              name="subject"
              label={t('learning.subject')}
              options={assistantSubjects.map((s) => option(s, t(`assistant.subject_${s}`)))}
              defaultValue={sent.text('subject', subject)}
              error={state.errors?.subject}
            />
            <Select
              id="skill-paths-grade"
              name="grade"
              label={t('learning.grade')}
              options={gradeLevels.map((g) => option(g, g === 'K' ? t('drafts.grade_K') : g))}
              defaultValue={sent.text('grade', grade)}
              error={state.errors?.grade}
            />
            <Select
              id="skill-paths-language"
              name="language"
              label={t('learning.language')}
              options={locales.map((l) => option(l, localeInfo[l].nativeName))}
              defaultValue={sent.text('language', locale)}
            />
          </div>
          {props.learningSupports === true ? (
            <StudentSupportsSwitch
              locale={locale}
              defaultChecked={sent.key === '' || sent.checked('studentSupports')}
            />
          ) : null}
          <p className="hint ai-hint">{t('skills.pathsAi')}</p>
          <div className="sticky-actions skill-paths-actions">
            <span className="muted" aria-live="polite">
              {t('skills.pathsReady', { count: ready })} ·{' '}
              {t('skills.pathsLessons', { count: skillPathLessons })}
            </span>
            <Submit label={t('skills.pathsDraft')} />
          </div>
        </form>
      ) : (
        <p className="muted">{t('skills.pathsEmpty')}</p>
      )}
    </section>
  );
}
