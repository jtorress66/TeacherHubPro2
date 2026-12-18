import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '../shared/ids.ts';
import type { Role } from './roles.ts';
import {
  assignableRoles,
  canDeleteSchool,
  checkMove,
  checkRemoval,
  checkAccountEdit,
  checkRoleChange,
  isOwner,
} from './admin-rules.ts';

const person = (id: string, role: Role, school = 's1') => ({
  id: id as UserId,
  schoolId: school as SchoolId,
  role,
  email: `${id}@school.edu`,
});

/** The founder's address, as OWNER_EMAIL sets it. */
const ownerEmail = 'founder@school.edu';
const owner = person('founder', 'super_admin', 's0');
const refused = { ok: false, error: { code: 'forbidden' } };

const schoolAdmin = person('a1', 'school_admin');
const superAdmin = person('sa', 'super_admin', 's9');
const teacher = person('t1', 'teacher');

describe('assignableRoles', () => {
  it('lets a school admin give teacher, principal or school admin, and only the owner give super admin', () => {
    const school = ['teacher', 'principal', 'school_admin'];
    expect(assignableRoles(schoolAdmin, ownerEmail)).toEqual(school);
    expect(assignableRoles(owner, ownerEmail)).toEqual([...school, 'super_admin']);
    // Another super admin gives everything but super admin.
    expect(assignableRoles(superAdmin, ownerEmail)).toEqual(school);
    // With no owner set, no one gives super admin.
    expect(assignableRoles(owner, null)).toEqual(school);
    expect(assignableRoles(teacher, ownerEmail)).toEqual([]);
  });

  it('gives a principal nothing to give: the role only views', () => {
    expect(assignableRoles(person('p1', 'principal'), ownerEmail)).toEqual([]);
  });
});

describe('checkRoleChange', () => {
  it("lets an admin change a user's role in their school", () => {
    expect(checkRoleChange(schoolAdmin, teacher, 'school_admin', ownerEmail)).toEqual({
      ok: true,
      value: true,
    });
    expect(checkRoleChange(owner, teacher, 'super_admin', ownerEmail)).toEqual({
      ok: true,
      value: true,
    });
  });

  it('refuses your own role, a role you may not give, a super admin and another school', () => {
    expect(checkRoleChange(schoolAdmin, schoolAdmin, 'teacher', ownerEmail)).toEqual({
      ok: false,
      error: { code: 'own_account' },
    });
    expect(checkRoleChange(schoolAdmin, teacher, 'super_admin', ownerEmail)).toEqual(refused);
    expect(checkRoleChange(schoolAdmin, person('x', 'super_admin'), 'teacher', ownerEmail)).toEqual(
      refused,
    );
    expect(
      checkRoleChange(schoolAdmin, person('y', 'teacher', 's2'), 'school_admin', ownerEmail),
    ).toEqual(refused);
    expect(checkRoleChange(teacher, person('z', 'teacher'), 'school_admin', ownerEmail)).toEqual(
      refused,
    );
  });
});

describe('the owner', () => {
  it('is the account with the owner address, whatever its case; none when it is not set', () => {
    expect(isOwner({ email: 'Founder@School.edu' }, ' founder@school.edu ')).toBe(true);
    expect(isOwner({ email: 'sa@school.edu' }, ownerEmail)).toBe(false);
    expect(isOwner({ email: 'founder@school.edu' }, null)).toBe(false);
    expect(isOwner({ email: 'founder@school.edu' }, '')).toBe(false);
  });

  it('alone makes or unmakes a super admin', () => {
    expect(checkRoleChange(owner, teacher, 'super_admin', ownerEmail).ok).toBe(true);
    expect(checkRoleChange(owner, superAdmin, 'teacher', ownerEmail).ok).toBe(true);
    expect(checkRoleChange(superAdmin, teacher, 'super_admin', ownerEmail)).toEqual(refused);
    expect(
      checkRoleChange(superAdmin, person('sb', 'super_admin', 's1'), 'teacher', ownerEmail),
    ).toEqual(refused);
    // Another super admin still manages teachers and school admins anywhere.
    expect(checkRoleChange(superAdmin, teacher, 'school_admin', ownerEmail).ok).toBe(true);
  });

  it('cannot be changed, edited or removed by anyone else', () => {
    expect(checkRoleChange(superAdmin, owner, 'teacher', ownerEmail)).toEqual(refused);
    expect(checkAccountEdit(superAdmin, owner, ownerEmail)).toEqual(refused);
    expect(checkRemoval(superAdmin, owner, 0, ownerEmail)).toEqual(refused);
  });

  it('alone edits or removes another super admin, who may still edit their own account', () => {
    expect(checkAccountEdit(owner, superAdmin, ownerEmail).ok).toBe(true);
    expect(checkRemoval(owner, superAdmin, 0, ownerEmail).ok).toBe(true);
    expect(checkAccountEdit(person('sb', 'super_admin'), superAdmin, ownerEmail)).toEqual(refused);
    expect(checkAccountEdit(superAdmin, superAdmin, ownerEmail).ok).toBe(true);
    expect(checkAccountEdit(superAdmin, teacher, ownerEmail).ok).toBe(true);
  });
});

describe('checkRemoval and checkMove', () => {
  it('refuses removing yourself, or anyone who still owns classes', () => {
    expect(checkRemoval(superAdmin, teacher, 0, ownerEmail)).toEqual({ ok: true, value: true });
    expect(checkRemoval(superAdmin, superAdmin, 0, ownerEmail)).toEqual({
      ok: false,
      error: { code: 'own_account' },
    });
    expect(checkRemoval(superAdmin, teacher, 2, ownerEmail)).toEqual({
      ok: false,
      error: { code: 'has_classes' },
    });
  });

  it('moves a user to another school only when they own no classes', () => {
    expect(checkMove(0)).toEqual({ ok: true, value: true });
    expect(checkMove(1)).toEqual({ ok: false, error: { code: 'has_classes' } });
  });
});

describe('canDeleteSchool', () => {
  it('deletes only a school without users', () => {
    expect(canDeleteSchool(0)).toBe(true);
    expect(canDeleteSchool(1)).toBe(false);
  });
});
