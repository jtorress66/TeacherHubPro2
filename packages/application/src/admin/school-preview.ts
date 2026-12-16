import {
  ok,
  setSchoolPreview,
  type AuditEventId,
  type Result,
  type School,
  type SchoolId,
  type User,
} from '@thp/domain';
import type { AuditLog, Clock, IdGenerator, SchoolRepository } from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { requireOwner } from './admin-access.ts';

interface PreviewDeps {
  readonly schools: SchoolRepository;
  readonly auditLog: AuditLog;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  /** The platform owner's address (OWNER_EMAIL): only the owner opens the 2.0 preview. */
  readonly ownerEmail: string | null;
}

/**
 * The owner turns the TeacherHubPro 2.0 preview on or off for one school (a pilot school sees the
 * 2.0 screens first). Each change is written in the school's activity log.
 */
export class SetSchoolPreview {
  constructor(private readonly deps: PreviewDeps) {}

  /** Whether the person may turn the preview on or off: the owner only. */
  isOpenTo(actor: User): boolean {
    return requireOwner(actor, this.deps.ownerEmail).ok;
  }

  async execute(input: {
    readonly actor: User;
    readonly schoolId: SchoolId;
    readonly on: boolean;
  }): Promise<Result<School, UseCaseError>> {
    const { actor, schoolId, on } = input;
    const allowed = requireOwner(actor, this.deps.ownerEmail);
    if (!allowed.ok) return allowed;
    const school = await this.deps.schools.findById(schoolId);
    if (school === null) return fail('not_found');
    if (school.preview === on) return ok(school);
    const changed = setSchoolPreview(school, on);
    await this.deps.schools.save(changed);
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId,
      actorId: actor.id,
      action: on ? 'school_preview_turned_on' : 'school_preview_turned_off',
      targetId: null,
      at: this.deps.clock.now(),
      review: null,
      count: null,
      classId: null,
    });
    return ok(changed);
  }
}
