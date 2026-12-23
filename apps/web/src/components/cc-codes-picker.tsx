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
 * "Choose US Common Core codes" for a week: pick a subject (Math, English Language Arts, or
 * literacy in science or in history) and a grade, then tick codes to add, one per line, to the
 * week's US Common Core box.
 */
export function CcCodesPicker(props: {
  readonly locale: Locale;
  /** The week's US Common Core box. */
  readonly inputId: string;
  /** The class's grade, when it can be read. */
  readonly startGrade: GradeLevel | null;
  /** The subject the plan is about, when it is known. */
  readonly startSubject: StandardSubject | null;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [subject, setSubject] = useState<StandardSubject>(props.startSubject ?? 'math');
  const [grade, setGrade] = useState<GradeLevel>(props.startGrade ?? 'K');
  const subjectName = t(`planner.ccSubject_${subject}`);
  const gradeName = grade === 'K' ? t('drafts.grade_K') : grade;
  return (
    <div className="pr-category cc-picker">
      <div className="field">
        <label htmlFor={`${id}-subject`}>{t('planner.ccSubject')}</label>
        <select
          id={`${id}-subject`}
          value={subject}
          onChange={(event) => {
            setSubject(event.target.value as StandardSubject);
          }}
        >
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
          value={grade}
          onChange={(event) => {
            setGrade(event.target.value as GradeLevel);
          }}
        >
          {gradeLevels.map((option) => (
            <option key={option} value={option}>
              {option === 'K' ? t('drafts.grade_K') : option}
            </option>
          ))}
        </select>
      </div>
      <CodesPicker
        locale={props.locale}
        button={t('planner.ccChoose')}
        buttonLabel={t('planner.ccChoose')}
        title={t('planner.ccChooseFor', { subject: subjectName, grade: gradeName })}
        inputId={props.inputId}
        empty={t('planner.ccNoneSubject')}
        separator={'\n'}
        load={() => codesFor(subject, grade)}
      />
    </div>
  );
}
