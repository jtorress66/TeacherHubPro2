'use client';

import { useId, useState } from 'react';
import { gradeLevels, standardSubjects, type GradeLevel, type StandardSubject } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { CodesPicker, type PickableCode } from './codes-picker.tsx';

const loaded = new Map<string, Promise<readonly PickableCode[]>>();

function codesFor(subject: StandardSubject, grade: GradeLevel): Promise<readonly PickableCode[]> {
  const key = `${subject}|${grade}`;
  let codes = loaded.get(key);
  if (codes === undefined) {
    const query = new URLSearchParams({ subject, grade });
    codes = fetch(`/api/standards/cc?${query.toString()}`).then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as PickableCode[];
    });
    codes.catch(() => loaded.delete(key));
    loaded.set(key, codes);
  }
  return codes;
}

/**
 * "Choose US Common Core codes" for a week: ticked codes are added, one per line, to the week's US
 * Common Core box. The subject (Math, English Language Arts, or literacy in science or in history)
 * and grade come from the plan's own choice, or are asked for here; none is ever guessed.
 */
export function CcCodesPicker(props: {
  readonly locale: Locale;
  /** The week's US Common Core box. */
  readonly inputId: string;
  /** The plan's choice on its Common Core list; null when the plan uses another list. */
  readonly chosen: {
    readonly subject: StandardSubject | null;
    readonly grade: GradeLevel | null;
  } | null;
  /** What the plan is about, when Common Core has it. */
  readonly startSubject: string | null;
  readonly startGrade: GradeLevel | null;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [ownSubject, setSubject] = useState<StandardSubject | null>(
    standardSubjects.find((subject) => subject === props.startSubject) ?? null,
  );
  const [ownGrade, setGrade] = useState<GradeLevel | null>(null);
  const { subject, grade } = props.chosen ?? {
    subject: ownSubject,
    grade: ownGrade ?? props.startGrade,
  };
  return (
    <div className="pr-category cc-picker">
      {props.chosen === null ? (
        <>
          <div className="field">
            <label htmlFor={`${id}-subject`}>{t('planner.ccSubject')}</label>
            <select
              id={`${id}-subject`}
              value={subject ?? ''}
              onChange={(event) => {
                setSubject(event.target.value as StandardSubject);
              }}
            >
              {subject === null ? <option value="">{t('planner.pickSubject')}</option> : null}
              {standardSubjects.map((option) => (
                <option key={option} value={option}>
                  {t(`planner.ccSubject_${option}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${id}-grade`}>{t('planner.ccGrade')}</label>
            <select
              id={`${id}-grade`}
              value={grade ?? ''}
              onChange={(event) => {
                setGrade(event.target.value as GradeLevel);
              }}
            >
              {grade === null ? <option value="">{t('planner.pickGrade')}</option> : null}
              {gradeLevels.map((option) => (
                <option key={option} value={option}>
                  {option === 'K' ? t('drafts.grade_K') : option}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : null}
      {subject === null || grade === null ? null : (
        <CodesPicker
          locale={props.locale}
          button={t('planner.ccChoose')}
          buttonLabel={t('planner.ccChoose')}
          title={t('planner.ccChooseFor', {
            subject: t(`planner.ccSubject_${subject}`),
            grade: grade === 'K' ? t('drafts.grade_K') : grade,
          })}
          inputId={props.inputId}
          empty={t('planner.ccNoneSubject')}
          separator={'\n'}
          load={() => codesFor(subject, grade)}
        />
      )}
    </div>
  );
}
