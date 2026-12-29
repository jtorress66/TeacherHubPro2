import type { MessageKey } from '@thp/i18n';
import type { NavIconName } from '../components/nav-icons.tsx';

// The app's menu, for one person: the few pages every teacher opens daily are always in sight,
// and the rest wait in named groups that open with one tap, so nobody reads thirty links.

export interface MenuAccess {
  /** The school has TeacherHubPro 2.0. */
  readonly has2: boolean;
  readonly invites: boolean;
  readonly managesSchool: boolean;
  /** A school admin, who adds and removes its users. */
  readonly managesUsers: boolean;
  readonly isPrincipal: boolean;
  readonly seesPrivacy: boolean;
  readonly seesPilot: boolean;
  readonly isSuperAdmin: boolean;
}

/** What is waiting for the teacher on a page, counted by the layout. */
export type MenuCount = 'prep' | 'messages' | 'applications';

export interface MenuLink {
  /** Under /app; empty for the dashboard. */
  readonly path: string;
  readonly label: MessageKey;
  readonly icon: NavIconName;
  readonly count?: MenuCount;
}

const link = (path: string, label: MessageKey, icon: NavIconName, count?: MenuCount): MenuLink => ({
  path,
  label,
  icon,
  ...(count === undefined ? {} : { count }),
});

const when = (shown: boolean, ...links: readonly MenuLink[]) => (shown ? links : []);

/** Each group's name in the messages. */
export const menuTitles = {
  create: 'groupCreate',
  practice: 'groupPractice',
  families: 'groupFamilies',
  school: 'groupSchool',
  account: 'groupAccount',
} as const;

/** All that is left once the trial or plan ends: choosing a plan, and downloading or deleting. */
export const afterPlanLinks: readonly MenuLink[] = [
  link('/billing', 'nav.billing', 'billing'),
  link('/settings', 'nav.settings', 'settings'),
];

/** The menu's links by group. Labels are message keys. */
export function appMenu(access: MenuAccess) {
  const everyday: readonly MenuLink[] = [
    link('', 'nav.dashboard', 'dashboard'),
    link('/classes', 'nav.classes', 'classes'),
    link('/attendance', 'nav.attendance', 'attendance'),
    link('/plans', 'nav.lessonPlans', 'plans'),
    link('/assignments', 'nav.assignments', 'assignments'),
    link('/gradebook', 'nav.gradebook', 'gradebook'),
    link('/assistant', 'nav.assistant', 'assistant'),
    ...when(access.isSuperAdmin, link('/super-admin', 'nav.superAdmin', 'superAdmin')),
  ];
  const groups = [
    {
      id: 'create',
      links: [
        link('/courses', 'courses.nav', 'courses'),
        link('/presentations', 'nav.presentations', 'presentations'),
        link('/rubrics', 'nav.rubrics', 'rubrics'),
        link('/prep', 'nav.prep', 'prep', 'prep'),
        ...when(access.has2, link('/library', 'skills.libraryNav', 'library')),
      ],
    },
    {
      id: 'practice',
      links: [
        link('/games', 'nav.games', 'games'),
        link('/live', 'nav.live', 'live'),
        link('/learning', 'nav.learning', 'learning'),
      ],
    },
    {
      id: 'families',
      links: [
        link('/messages', 'familyMessages.navLink', 'messages', 'messages'),
        link('/announcements', 'schoolNews.navAnnouncements', 'announcements'),
        link('/school-calendar', 'schoolNews.navCalendar', 'schoolCalendar'),
        link('/lunch-menu', 'lunchMenu.navLink', 'lunchMenu'),
        link('/documents', 'documents.navLink', 'documents'),
        link('/consent', 'consent.navLink', 'consent'),
      ],
    },
    {
      id: 'school',
      links: [
        link('/students', 'student360.navLink', 'students'),
        link('/curriculum', 'curriculum.link', 'curriculum'),
        ...when(
          access.managesSchool,
          link('/school', 'nav.schoolOverview', 'schoolOverview'),
          link('/applications', 'admissions.navLink', 'applications', 'applications'),
        ),
        ...when(access.managesUsers, link('/admin', 'nav.schoolUsers', 'admin')),
        // A principal opens these from the menu; whoever runs the school, from School overview.
        ...when(
          access.has2 && access.isPrincipal,
          link('/school/learning', 'skills.schoolNav', 'schoolOverview'),
          link('/school/curriculum-map', 'standards.mapTitle', 'curriculum'),
        ),
        link('/approvals', 'nav.approvals', 'approvals'),
        link('/semesters', 'nav.semesters', 'semesters'),
        ...when(access.seesPrivacy, link('/privacy', 'skills.privacyNav', 'privacy')),
        // Verified impact reports are for the same people as the pilot.
        ...when(
          access.seesPilot,
          link('/pilot', 'skills.pilotNav', 'pilot'),
          link('/impact', 'skills.impactNav', 'impact'),
        ),
      ],
    },
    {
      id: 'account',
      links: [
        ...when(access.has2, link('/growth', 'skills.growthNav', 'growth')),
        link('/billing', 'nav.billing', 'billing'),
        ...when(access.invites, link('/invite', 'nav.invite', 'invite')),
        link('/integrations', 'nav.connectedTools', 'connectedTools'),
        link('/settings', 'nav.settings', 'settings'),
      ],
    },
  ] as const satisfies readonly { readonly id: string; readonly links: readonly MenuLink[] }[];
  return { everyday, groups };
}

/** Pages that are not in the menu, and the page there that they open from. */
const opensFrom: readonly (readonly [page: string, from: string])[] = [
  ['standards', 'curriculum'],
  ['templates', 'plans'],
  ['lessons', 'presentations'],
];

/**
 * The menu link of the open page: the longest one it sits under. The dashboard is every page's
 * parent, so it is current only on itself.
 */
export function currentPath(pathname: string, hrefs: readonly string[]): string | null {
  const path = opensFrom.reduce(
    (current, [page, from]) =>
      current.replace(new RegExp(`/app/${page}(?=/|$)`, 'u'), `/app/${from}`),
    pathname,
  );
  const matches = hrefs.filter(
    (href) => path === href || (!href.endsWith('/app') && path.startsWith(`${href}/`)),
  );
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
}
