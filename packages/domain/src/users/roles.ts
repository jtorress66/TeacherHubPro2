import type { SchoolId } from '../shared/ids.ts';

/**
 * A principal views their school (its learning dashboard, activity, access log, consents and
 * privacy center) but changes nothing a school admin changes; they still teach their own classes.
 */
export const roles = ['teacher', 'principal', 'school_admin', 'super_admin'] as const;

export type Role = (typeof roles)[number];

interface HasRole {
  readonly role: Role;
  readonly schoolId: SchoolId;
}

/** Super admins administer every school; school admins only their own. */
export function isAdminOf(user: HasRole, schoolId: SchoolId): boolean {
  if (user.role === 'super_admin') return true;
  return user.role === 'school_admin' && user.schoolId === schoolId;
}

/** Who may view a school's leadership pages: its admins and principals, and super admins. */
export function viewsSchool(user: HasRole, schoolId: SchoolId): boolean {
  if (isAdminOf(user, schoolId)) return true;
  return user.role === 'principal' && user.schoolId === schoolId;
}
