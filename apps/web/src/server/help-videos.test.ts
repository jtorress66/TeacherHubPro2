import { describe, expect, it } from 'vitest';
import { filmedChapters } from './demo-tour.ts';
import { chapterForPath, helpVideoChapters } from './help-videos.ts';

describe('chapterForPath', () => {
  it.each([
    ['/en/app', 'start'],
    ['/es/app/classes', 'classes'],
    ['/en/app/classes/c1', 'classes'],
    ['/en/app/classes/c1/students/s1', 'students'],
    ['/en/app/students', 'students'],
    ['/en/app/classes/c1/skills', 'students'],
    ['/en/app/classes/c1/skills/family', 'students'],
    ['/en/app/classes/c1/helper', 'learning'],
    ['/en/app/classes/c1/projects/p1', 'learning'],
    ['/en/app/assignments', 'assignments'],
    ['/en/app/growth', 'growth'],
    ['/en/app/library/s1', 'growth'],
    ['/en/app/attendance', 'classes'],
    ['/en/app/classes/c1/attendance/report', 'classes'],
    ['/en/app/plans', 'planning'],
    ['/en/app/plans/new', 'planning'],
    ['/en/app/templates', 'planning'],
    ['/en/app/curriculum', 'planning'],
    ['/en/app/assistant', 'assistant'],
    ['/en/app/rubrics/r1', 'assistant'],
    ['/en/app/presentations', 'presentations'],
    ['/en/app/prep/b1', 'prep'],
    ['/en/app/classes/c1/assignments/a1', 'assignments'],
    ['/en/app/classes/c1/assignments/a1/submissions', 'assignments'],
    ['/en/app/classes/c1/student-links', 'assignments'],
    ['/en/app/gradebook', 'gradebook'],
    ['/en/app/classes/c1/gradebook', 'gradebook'],
    ['/en/app/classes/c1/report-cards', 'gradebook'],
    ['/en/app/games/g1', 'games'],
    ['/en/app/live', 'live'],
    ['/en/app/learning', 'learning'],
    ['/en/app/announcements', 'families'],
    ['/en/app/messages/s1', 'families'],
    ['/en/app/classes/c1/portal-links', 'families'],
    ['/en/app/classes/c1/progress/b1', 'families'],
    ['/en/app/classes/c1/pickup-list', 'families'],
    ['/en/app/classes/c1/sub-packet', 'substitutes'],
    ['/en/app/integrations', 'connections'],
    ['/en/app/school', 'schools'],
    ['/en/app/approvals', 'schools'],
    ['/en/app/applications/x1', 'schools'],
  ])('shows the matching video on %s', (path, chapter) => {
    expect(chapterForPath(path)).toBe(chapter);
  });

  it.each([
    '/en/app/settings',
    '/en/app/billing',
    '/en/app/super-admin',
    // No video explains these pages, so none is offered: a wrong one confuses.
    '/en/app/classes/c1/curriculum-map',
    '/en/app/classes/c1/standards',
    '/en/app/school/curriculum-map',
    '/en/app/school/curriculum-map/schedule',
    '/en/app/plans/p1/print',
    '/en/app/presentations/p1/present',
    '/en/app/classes/c1/report-cards/print',
    '/en/login',
  ])('shows no video on %s', (path) => {
    expect(chapterForPath(path)).toBeNull();
  });

  it('only points at chapters the /demo tour has videos for', () => {
    const tour = new Set<string>(filmedChapters.map((chapter) => chapter.id));
    for (const chapter of helpVideoChapters) expect(tour.has(chapter)).toBe(true);
  });
});
