import {
  mapFilters,
  stateLists,
  stateListIds,
  type MapBasis,
  type MapFilter,
  type StandardInfo,
  type StandardsBook,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { courseValue, reteachMinutes, topicOf } from './reteach-prefill.ts';

/** The filter a link asks for; anything else shows every standard. */
export const mapFilterOf = (value: string | undefined): MapFilter | null =>
  mapFilters.find((filter) => filter === value) ?? null;

/** What a map follows, in words: "US Common Core · Math · Grade 4" or a course's own name. */
export function basisName(locale: Locale, basis: MapBasis, book: StandardsBook): string {
  const t = createTranslator(locale);
  const { standardsList, subject, grade, course } = basis;
  const list =
    standardsList === 'own'
      ? (book.lists.own?.name ?? t('standards.set_own'))
      : t(`standards.set_${standardsList}`);
  const state = stateListIds.find((id) => id === standardsList);
  const courses = state === undefined ? [] : stateLists[state].courses;
  const place =
    courses.find(({ id }) => id === course)?.name ??
    (grade === 'K' ? t('drafts.grade_K') : t('standards.mapGrade', { grade }));
  return [list, t(`assistant.subject_${subject}`), place].join(' · ');
}

/** The months by number, 1 to 12, in the page's language. */
export function monthNames(locale: Locale): Readonly<Record<number, string>> {
  const format = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [i + 1, format.format(new Date(Date.UTC(2026, i, 1)))]),
  );
}

interface ScheduleChoice {
  readonly standardsList: string;
  readonly subject: string;
  readonly grade: string;
  readonly course: string | null;
}

/**
 * The page of one schedule, for a list, subject, grade and course. `from` is the class whose map
 * it was opened from, to go back to.
 */
export function scheduleHref(
  locale: Locale,
  choice: ScheduleChoice,
  from: string | null = null,
): string {
  const search = new URLSearchParams({
    list: choice.standardsList,
    subject: choice.subject,
    grade: choice.grade,
    ...(choice.course === null || choice.course === '' ? {} : { course: choice.course }),
    ...(from === null ? {} : { from }),
  });
  return `/${locale}/app/school/curriculum-map/schedule?${search.toString()}`;
}

/** What such a link asks for; null when it names no subject and grade. */
export function scheduleChoice(
  search: Readonly<Record<string, string | string[] | undefined>>,
): ScheduleChoice | null {
  const text = (name: string) => {
    const value = search[name];
    return typeof value === 'string' ? value : '';
  };
  const [subject, grade] = [text('subject'), text('grade')];
  if (subject === '' || grade === '') return null;
  return { standardsList: text('list'), subject, grade, course: text('course') };
}

/** The class such a link was opened from; anything that is not a plain id is ignored. */
export function scheduleFrom(
  search: Readonly<Record<string, string | string[] | undefined>>,
): string | null {
  const { from } = search;
  return typeof from === 'string' && /^[\w-]+$/u.test(from) ? from : null;
}

/**
 * The AI assistant, filled in for a lesson that reviews an earlier standard before one on the
 * map. Only the codes and what they say are sent: nothing about the class or its students.
 */
export function reviewHref(
  locale: Locale,
  basis: MapBasis,
  code: string,
  earlier: StandardInfo,
): string {
  const search = new URLSearchParams({
    type: 'lesson_plan',
    subject: basis.subject,
    grade: basis.grade,
    language: locale,
    topic: topicOf(earlier),
    instructions: createTranslator(locale)('standards.earlierInstructions', {
      earlier: earlier.code,
      code,
    }),
    durationMinutes: String(reteachMinutes),
    ...courseValue(code),
  });
  return `/${locale}/app/assistant?${search.toString()}`;
}
