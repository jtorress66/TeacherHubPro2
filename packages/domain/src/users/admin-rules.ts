import type { SchoolId, UserId } from '../shared/ids.ts';
import { err, ok, type Result } from '../shared/result.ts';
import { isAdminOf, roles, type Role } from './roles.ts';

interface Person {
  readonly id: UserId;
  readonly schoolId: SchoolId;
  readonly role: Role;
  readonly email: string;
}

/**
 * The platform owner (the founder): the account whose email is the configured owner address.
 * Only the owner gives or takes the super admin role, and no one else changes the owner's account.
 * With no owner address set, no one is the owner.
 */
export function isOwner(person: Pick<Person, 'email'>, ownerEmail: string | null): boolean {
  const owner = ownerEmail?.trim().toLowerCase() ?? '';
  return owner !== '' && person.email.trim().toLowerCase() === owner;
}

/** Why an admin action is refused. */
export interface AdminRefusal {
  readonly code: 'forbidden' | 'own_account' | 'has_classes';
}

const refuse = (code: AdminRefusal['code']) => err<AdminRefusal>({ code });

/**
 * The roles an actor may give: school admins up to school admin (principal included), other super admins too, and
 * super admin only by the owner.
 */
export function assignableRoles(
  actor: Pick<Person, 'role' | 'email'>,
  ownerEmail: string | null,
): readonly Role[] {
  const school: readonly Role[] = ['teacher', 'principal', 'school_admin'];
  if (actor.role === 'super_admin') return isOwner(actor, ownerEmail) ? roles : school;
  if (actor.role === 'school_admin') return school;
  return [];
}

/**
 * An admin of the target's school may give a role they are allowed to give, but never change
 * their own role; only the owner makes or unmakes a super admin, and no one else touches the
 * owner.
 */
export function checkRoleChange(
  actor: Person,
  target: Person,
  role: Role,
  ownerEmail: string | null,
): Result<true, AdminRefusal> {
  if (actor.id === target.id) return refuse('own_account');
  if (!isAdminOf(actor, target.schoolId)) return refuse('forbidden');
  const allowed = assignableRoles(actor, ownerEmail);
  if (!allowed.includes(role) || !allowed.includes(target.role)) return refuse('forbidden');
  if (isOwner(target, ownerEmail)) return refuse('forbidden');
  return ok(true);
}

/**
 * Who may edit a super admin's account (name, email, school): the owner, or the super admin
 * themselves. Anyone else's account follows the usual admin rules.
 */
export function checkAccountEdit(
  actor: Person,
  target: Person,
  ownerEmail: string | null,
): Result<true, AdminRefusal> {
  if (target.role !== 'super_admin' || actor.id === target.id) return ok(true);
  return isOwner(actor, ownerEmail) && !isOwner(target, ownerEmail)
    ? ok(true)
    : refuse('forbidden');
}

/**
 * Nobody removes themselves; only the owner removes a super admin, and no one removes the owner;
 * a teacher's classes are handed over first.
 */
export function checkRemoval(
  actor: Person,
  target: Person,
  ownedClasses: number,
  ownerEmail: string | null,
): Result<true, AdminRefusal> {
  if (actor.id === target.id) return refuse('own_account');
  const edit = checkAccountEdit(actor, target, ownerEmail);
  if (!edit.ok) return edit;
  return checkMove(ownedClasses);
}

/** Classes belong to their school, so a teacher changes schools only without classes. */
export const checkMove = (ownedClasses: number): Result<true, AdminRefusal> =>
  ownedClasses > 0 ? refuse('has_classes') : ok(true);

/** A school is deleted only when no one belongs to it. */
export const canDeleteSchool = (userCount: number): boolean => userCount === 0;
