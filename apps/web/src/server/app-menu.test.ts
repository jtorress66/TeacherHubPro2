import { describe, expect, it } from 'vitest';
import { appMenu, currentPath, type MenuAccess } from './app-menu.ts';

const teacher: MenuAccess = {
  has2: true,
  invites: false,
  managesSchool: false,
  managesUsers: false,
  isPrincipal: false,
  seesPrivacy: false,
  seesPilot: false,
  isSuperAdmin: false,
};
const everything: MenuAccess = {
  has2: true,
  invites: true,
  managesSchool: true,
  managesUsers: true,
  isPrincipal: true,
  seesPrivacy: true,
  seesPilot: true,
  isSuperAdmin: true,
};

const group = (access: MenuAccess, id: string) =>
  appMenu(access)
    .groups.find((one) => one.id === id)
    ?.links.map(({ path }) => path);

describe('appMenu', () => {
  it('always shows the seven things a teacher uses every day', () => {
    expect(appMenu(teacher).everyday.map(({ path }) => path)).toEqual([
      '',
      '/classes',
      '/attendance',
      '/plans',
      '/assignments',
      '/gradebook',
      '/assistant',
    ]);
  });

  it('puts the rest in five named groups', () => {
    expect(appMenu(teacher).groups.map(({ id }) => id)).toEqual([
      'create',
      'practice',
      'families',
      'school',
      'account',
    ]);
    expect(group(teacher, 'practice')).toEqual(['/games', '/live', '/learning']);
  });

  it('shows a teacher nothing that only school leaders use', () => {
    expect(group(teacher, 'school')).toEqual([
      '/students',
      '/curriculum',
      '/approvals',
      '/semesters',
    ]);
    expect(group(teacher, 'account')).not.toContain('/invite');
  });

  it('gives whoever runs the school, its principal and the super admin their pages', () => {
    expect(group({ ...teacher, managesSchool: true }, 'school')).toEqual(
      expect.arrayContaining(['/school', '/applications']),
    );
    expect(group({ ...teacher, isPrincipal: true }, 'school')).toEqual(
      expect.arrayContaining(['/school/learning', '/school/curriculum-map']),
    );
    expect(appMenu({ ...teacher, isSuperAdmin: true }).everyday.at(-1)?.path).toBe('/super-admin');
  });

  it('leaves out the 2.0 pages where the school does not have them', () => {
    const paths = [...(group({ ...teacher, has2: false }, 'create') ?? [])].concat(
      group({ ...teacher, has2: false }, 'account') ?? [],
    );
    expect(paths).not.toContain('/library');
    expect(paths).not.toContain('/growth');
  });

  it('never lists a page twice', () => {
    const { everyday, groups } = appMenu(everything);
    const paths = [...everyday, ...groups.flatMap(({ links }) => links)].map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('currentPath', () => {
  const hrefs = ['/en/app', '/en/app/school', '/en/app/school/learning', '/en/app/curriculum'];

  it('marks the closest page above the open one', () => {
    expect(currentPath('/en/app/school/learning', hrefs)).toBe('/en/app/school/learning');
    expect(currentPath('/en/app/school/x', hrefs)).toBe('/en/app/school');
    expect(currentPath('/en/app/standards/own', hrefs)).toBe('/en/app/curriculum');
    expect(currentPath('/en/login', hrefs)).toBeNull();
  });

  it('marks where a page outside the menu belongs, and the dashboard only on itself', () => {
    const menu = [...hrefs, '/en/app/plans', '/en/app/presentations'];
    expect(currentPath('/en/app', menu)).toBe('/en/app');
    expect(currentPath('/en/app/templates', menu)).toBe('/en/app/plans');
    expect(currentPath('/en/app/lessons/s1/results', menu)).toBe('/en/app/presentations');
    expect(currentPath('/en/app/lti/place', menu)).toBeNull();
  });
});
