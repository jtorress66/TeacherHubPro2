import {
  canManageSchool,
  checkStandardRows,
  createSchoolStandards,
  defaultStandardsList,
  ok,
  type AuditAction,
  type AuditEventId,
  type CheckedStandardRow,
  type Result,
  type SchoolStandards,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  Clock,
  IdGenerator,
  SchoolRepository,
  SchoolStandardsRepository,
  SubscriptionRepository,
  UserRepository,
} from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { parseStandardsCsv, type StandardsCsvError, type StandardWords } from './standards-csv.ts';

interface AccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly schoolStandards: SchoolStandardsRepository;
}

interface ChangeDeps extends AccessDeps {
  readonly auditLog: AuditLog;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

/** The school's admins and its account owner manage its list; everyone else in it reads it. */
const mayManage = async (deps: AccessDeps, actor: User): Promise<boolean> =>
  canManageSchool(actor, await findSchoolSubscription(deps.subscriptions, actor.schoolId));

const record = (deps: ChangeDeps, actor: User, action: AuditAction, count: number | null) =>
  deps.auditLog.record({
    id: deps.ids.next() as AuditEventId,
    schoolId: actor.schoolId,
    actorId: actor.id,
    action,
    targetId: actor.schoolId,
    at: deps.clock.now(),
    review: null,
    count,
    classId: null,
  });

export interface SchoolStandardsView {
  readonly list: SchoolStandards | null;
  readonly canManage: boolean;
  /** Who confirmed that the school may use the list; null once they left the school. */
  readonly confirmedBy: string | null;
}

/** The actor's own school's list, for everyone in the school. */
export class GetSchoolStandards {
  constructor(private readonly deps: AccessDeps & { readonly users: UserRepository }) {}

  async execute(input: { readonly actor: User }): Promise<SchoolStandardsView> {
    const { actor } = input;
    const list = await this.deps.schoolStandards.find(actor.schoolId);
    const by =
      list === null ? null : await this.deps.users.findById(actor.schoolId, list.confirmedBy);
    return {
      list,
      canManage: await mayManage(this.deps, actor),
      confirmedBy: by?.name ?? null,
    };
  }
}

export interface StandardsPreview {
  readonly rows: readonly CheckedStandardRow[];
  /** How many standards the rows make: one listed once per grade counts once. */
  readonly standards: number;
  readonly problems: number;
}

/** Reads a list and says what is wrong with each row. It saves nothing. */
export class CheckSchoolStandards {
  constructor(private readonly deps: AccessDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly text: string;
    readonly words: StandardWords;
  }): Promise<Result<StandardsPreview, UseCaseError | StandardsCsvError>> {
    if (!(await mayManage(this.deps, input.actor))) return fail('forbidden');
    const parsed = parseStandardsCsv(input.text, input.words);
    if (!parsed.ok) return parsed;
    const { rows, standards } = checkStandardRows(parsed.value);
    return ok({
      rows,
      standards: standards.length,
      problems: rows.filter(({ problem }) => problem !== null).length,
    });
  }
}

/**
 * Saves the school's list, replacing the one it has, once every row is good and someone confirms
 * that the school may use it. Plans and work saved with older codes keep them.
 */
export class SaveSchoolStandards {
  constructor(private readonly deps: ChangeDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly name: string;
    readonly text: string;
    readonly words: StandardWords;
    readonly allowed: boolean;
  }): Promise<Result<SchoolStandards, UseCaseError | StandardsCsvError>> {
    const { actor } = input;
    if (!(await mayManage(this.deps, actor))) return fail('forbidden');
    const parsed = parseStandardsCsv(input.text, input.words);
    if (!parsed.ok) return parsed;
    const list = createSchoolStandards({
      schoolId: actor.schoolId,
      name: input.name,
      rows: parsed.value,
      allowed: input.allowed,
      by: actor.id,
      now: this.deps.clock.now(),
    });
    if (!list.ok) return list;
    await this.deps.schoolStandards.save(list.value);
    await record(this.deps, actor, 'standards_added', list.value.standards.length);
    return list;
  }
}

/** Removes the school's list; a school that had it as its main list goes back to Common Core. */
export class RemoveSchoolStandards {
  constructor(private readonly deps: ChangeDeps & { readonly schools: SchoolRepository }) {}

  async execute(input: { readonly actor: User }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    if (!(await mayManage(this.deps, actor))) return fail('forbidden');
    if ((await this.deps.schoolStandards.find(actor.schoolId)) === null) return fail('not_found');
    const school = await this.deps.schools.findById(actor.schoolId);
    if (school?.standardsList === 'own') {
      await this.deps.schools.save({ ...school, standardsList: defaultStandardsList });
    }
    await this.deps.schoolStandards.remove(actor.schoolId);
    await record(this.deps, actor, 'standards_removed', null);
    return ok(true);
  }
}
