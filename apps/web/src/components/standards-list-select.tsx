import { useEffect, useRef, useState } from 'react';
import {
  coursesOf,
  isGradeLevel,
  standardsListIds,
  texasCourses,
  washingtonCourses,
  type AssistantSubject,
  type ListCourse,
  type StandardsListId,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { Select } from './form-fields.tsx';
import type { Prefill } from '../server/form-values.ts';

/** The lists a school can choose from: its main one, and its own by name when it added one. */
export interface SchoolLists {
  readonly main: StandardsListId;
  readonly ownName: string | null;
}

/** The lists by name, for a choice on a form. The school's own appears only once it is added. */
export const standardsListOptions = (locale: Locale, ownName: string | null) => {
  const t = createTranslator(locale);
  return standardsListIds
    .filter((id) => id !== 'own' || ownName !== null)
    .map((id) => ({ id, name: id === 'own' ? (ownName ?? '') : t(`standards.set_${id}`) }));
};

/** The lists that go by course in high school. Only names: the codes stay on the server. */
const courseLists: Readonly<Record<string, readonly ListCourse[]>> = {
  texas: texasCourses,
  washington: washingtonCourses,
};

/** The courses to choose from for what the form asks: none where the grade tells which codes. */
function coursesAsked(form: HTMLFormElement): readonly ListCourse[] {
  const data = new FormData(form);
  const text = (name: string) => {
    const value = data.get(name);
    return typeof value === 'string' ? value : '';
  };
  const grade = text('grade');
  if (!isGradeLevel(grade) || text('kind') === 'conversational_english') return [];
  const courses = courseLists[text('standardsList')] ?? [];
  const found = coursesOf(courses, text('subject') as AssistantSubject, grade);
  return found.length > 1 ? found : [];
}

/**
 * The list the AI may take codes from; it starts on the school's main list. A list that goes by
 * course in high school also asks which course, following the form's own subject and grade.
 */
export function StandardsListSelect(props: {
  readonly locale: Locale;
  readonly lists: SchoolLists;
  readonly sent: Prefill;
  readonly errors: Readonly<Record<string, string>> | undefined;
  /** A starting course, as a link gives it. */
  readonly course?: string | undefined;
  /** Other help than how the AI uses the list. */
  readonly hints?: { readonly list: string; readonly course: string };
}) {
  const t = createTranslator(props.locale);
  const box = useRef<HTMLDivElement>(null);
  const [courses, setCourses] = useState<readonly ListCourse[]>([]);
  // After every render: a form can also change its subject and grade itself, with the class.
  useEffect(() => {
    const form = box.current?.closest('form');
    if (form === null || form === undefined) return;
    const read = () => {
      const now = coursesAsked(form);
      setCourses((before) =>
        before.length === now.length && before.every((c, i) => c.id === now[i]?.id) ? before : now,
      );
    };
    read();
    form.addEventListener('change', read);
    return () => {
      form.removeEventListener('change', read);
    };
  });
  // A course to choose is never left waiting in a closed "More options".
  const asksCourse = courses.length > 0;
  useEffect(() => {
    const section = box.current?.closest('details');
    if (asksCourse && section) section.open = true;
  }, [asksCourse]);
  return (
    <div ref={box} className="field-row standards-choice">
      <Select
        id="ai-standards-list"
        name="standardsList"
        label={t('planner.standardsList')}
        hint={props.hints?.list ?? t('planner.standardsListHint')}
        options={standardsListOptions(props.locale, props.lists.ownName)}
        defaultValue={props.sent.text('standardsList', props.lists.main)}
        error={props.errors?.standardsList}
      />
      {courses.length === 0 ? null : (
        <Select
          id="ai-standards-course"
          name="standardsCourse"
          label={t('planner.course')}
          hint={props.hints?.course ?? t('planner.courseHint')}
          empty={t('planner.pickCourse')}
          options={courses}
          defaultValue={props.sent.text('standardsCourse', props.course)}
          error={props.errors?.standardsCourse}
        />
      )}
    </div>
  );
}
