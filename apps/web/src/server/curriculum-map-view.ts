import {
  mapFilters,
  stateLists,
  stateListIds,
  type MapBasis,
  type MapFilter,
  type StandardsBook,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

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
