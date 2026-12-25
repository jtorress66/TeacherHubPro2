import type { TourChapterId } from './demo-tour.ts';

// "Watch how": each app page offers the narrated /demo video for its part of the app. The rules
// are checked in order, so a class's gradebook matches before the class itself.

const rules: readonly (readonly [pattern: RegExp, chapter: TourChapterId | null])[] = [
  // No video explains these pages yet: offering the class's or the school's would confuse.
  [/^\/classes\/[^/]+\/(curriculum-map|standards)(\/|$)/u, null],
  [/^\/school\/curriculum-map(\/|$)/u, null],
  [/^\/classes\/[^/]+\/(assignments|student-links)(\/|$)/u, 'assignments'],
  [/^\/classes\/[^/]+\/(gradebook|report-cards)(\/|$)/u, 'gradebook'],
  [/^\/classes\/[^/]+\/(portal-links|progress|pickup-list)(\/|$)/u, 'families'],
  [/^\/classes\/[^/]+\/sub-packet(\/|$)/u, 'substitutes'],
  [/^\/classes\/[^/]+\/(students|skills)(\/|$)/u, 'students'],
  [/^\/classes\/[^/]+\/(helper|projects)(\/|$)/u, 'learning'],
  [/^\/students(\/|$)/u, 'students'],
  [/^\/assignments(\/|$)/u, 'assignments'],
  [/^\/(growth|library)(\/|$)/u, 'growth'],
  [/^\/(classes|attendance)(\/|$)/u, 'classes'],
  [/^\/(plans|templates|curriculum|standards)(\/|$)/u, 'planning'],
  [/^\/(assistant|rubrics)(\/|$)/u, 'assistant'],
  [/^\/presentations(\/|$)/u, 'presentations'],
  [/^\/prep(\/|$)/u, 'prep'],
  [/^\/gradebook(\/|$)/u, 'gradebook'],
  [/^\/games(\/|$)/u, 'games'],
  [/^\/live(\/|$)/u, 'live'],
  [/^\/learning(\/|$)/u, 'learning'],
  [/^\/(announcements|school-calendar|lunch-menu|documents|consent|messages)(\/|$)/u, 'families'],
  [/^\/integrations(\/|$)/u, 'connections'],
  [/^\/(school|applications|approvals|admin)(\/|$)/u, 'schools'],
  [/^$/u, 'start'],
];

/** Every chapter some app page offers. */
export const helpVideoChapters: readonly TourChapterId[] = [
  ...new Set(rules.flatMap(([, chapter]) => (chapter === null ? [] : [chapter]))),
];

/** The /demo chapter whose video explains the app page at `pathname`, or null for none. */
export function chapterForPath(pathname: string): TourChapterId | null {
  const match = /^\/[a-z]{2}\/app(\/.*)?$/u.exec(pathname);
  if (match === null) return null;
  const rest = (match[1] ?? '').replace(/\/$/u, '');
  // A page to print or present fills the screen: no video there.
  if (/\/(print|present)$/u.test(rest)) return null;
  return rules.find(([pattern]) => pattern.test(rest))?.[1] ?? null;
}
