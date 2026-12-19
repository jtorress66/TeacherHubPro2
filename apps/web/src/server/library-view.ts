import type { CopyMade } from '@thp/application';
import {
  assistantSubjects,
  gradeLevels,
  isSharedKind,
  languages,
  sharedOrders,
  type SharedFilter,
  type SharedKind,
  type Language,
  type SharedOrder,
} from '@thp/domain';

type Query = Readonly<Record<string, string | string[] | undefined>>;

const first = (query: Query, key: string): string => {
  const value = query[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
};

const oneOf = <T extends string>(allowed: readonly T[], value: string): T | undefined =>
  (allowed as readonly string[]).includes(value) ? (value as T) : undefined;

export interface LibraryQuery {
  readonly filter: SharedFilter;
  readonly order: SharedOrder;
  /** The language filter as the form shows it: one language, or "all". */
  readonly language: Language | 'all';
}

/**
 * The library's filters from the address. Unknown values are ignored; with no language chosen
 * the library starts in the teacher's own, and "all" shows every language.
 */
export function libraryQuery(query: Query, teacherLanguage: Language): LibraryQuery {
  const kind = first(query, 'kind');
  const languageParam = first(query, 'language');
  const language =
    languageParam === 'all' ? 'all' : (oneOf(languages, languageParam) ?? teacherLanguage);
  const subject = oneOf(assistantSubjects, first(query, 'subject'));
  const grade = oneOf(gradeLevels, first(query, 'grade'));
  const standard = first(query, 'standard').slice(0, 40);
  const text = first(query, 'q').slice(0, 100);
  const filter: SharedFilter = {
    ...(isSharedKind(kind) ? { kind } : {}),
    ...(subject === undefined ? {} : { subject }),
    ...(grade === undefined ? {} : { grade }),
    ...(language === 'all' ? {} : { language }),
    ...(standard === '' ? {} : { standard }),
    ...(text === '' ? {} : { text }),
  };
  return { filter, order: oneOf(sharedOrders, first(query, 'order')) ?? 'newest', language };
}

/** Where a new copy opens for editing. */
export function copyPath(locale: string, made: CopyMade, classId: string | null): string {
  const app = `/${locale}/app`;
  const paths: Readonly<Record<SharedKind, string>> = {
    plan: `${app}/plans/${made.id}`,
    game: `${app}/games/${made.id}`,
    rubric: `${app}/rubrics/${made.id}`,
    project: `${app}/classes/${classId ?? ''}/projects/${made.id}`,
  };
  return paths[made.kind];
}

/** Where the teacher edits their own work (a project lives in its class). */
export function workPath(
  locale: string,
  kind: SharedKind,
  id: string,
  classId: string | null,
): string {
  return copyPath(locale, { kind, id }, classId);
}

/** The share form's address for one of the teacher's own plans, games, rubrics or projects. */
export const sharePath = (locale: string, kind: SharedKind, id: string): string =>
  `/${locale}/app/library/share?kind=${kind}&id=${encodeURIComponent(id)}`;
