import {
  matchesSchoolName,
  ok,
  type AuditEventId,
  type Result,
  type SchoolId,
  type User,
} from '@thp/domain';
import type { AuditLog, IdGenerator, SchoolEraser, SchoolRepository } from '@thp/ports';
import { schoolIsOpen, type SchoolAccessDeps } from '../accounts/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { requireOwner } from './admin-access.ts';

/**
 * The owner deletes a school whose trial or plan has ended, with everything in it, at once:
 * accounts, classes, students, grades, files and links. Its name is typed to confirm. A school
 * still on its trial, a paying one, or one with a super admin in it is never deleted this way.
 * The record goes in the owner's own activity log, as the school's own log goes with it.
 */
export class EraseEndedSchool {
  constructor(
    private readonly deps: SchoolAccessDeps & {
      readonly schools: SchoolRepository;
      readonly schoolEraser: SchoolEraser;
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly ownerEmail: string | null;
    },
  ) {}

  /** Whether the person may delete schools this way: the owner only. */
  isOpenTo(actor: User): boolean {
    return requireOwner(actor, this.deps.ownerEmail).ok;
  }

  async execute(input: {
    readonly actor: User;
    readonly schoolId: SchoolId;
    readonly typedName: string;
  }): Promise<Result<true, UseCaseError>> {
    const { deps } = this;
    const { actor, schoolId } = input;
    const allowed = requireOwner(actor, deps.ownerEmail);
    if (!allowed.ok) return allowed;
    const school = await deps.schools.findById(schoolId);
    if (school === null) return fail('not_found');
    if (await schoolIsOpen(deps, schoolId)) return fail('school_still_open');
    if (!matchesSchoolName(input.typedName, school.name)) return fail('name_mismatch');
    const now = deps.clock.now();
    await deps.schoolEraser.erase(
      { schoolId, requestedBy: actor.id, requestedAt: now, deleteAfter: now },
      now,
    );
    await deps.auditLog.record({
      id: deps.ids.next() as AuditEventId,
      schoolId: actor.schoolId,
      actorId: actor.id,
      action: 'school_erased',
      targetId: schoolId,
      at: now,
      review: null,
      count: null,
      classId: null,
    });
    return ok(true);
  }
}
