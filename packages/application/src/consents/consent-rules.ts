import {
  aiUseRules,
  defaultConsentRules,
  familyAgrees,
  invalid,
  ok,
  setConsentRules,
  type AiUseRule,
  type AuditEventId,
  type ConsentRules,
  type Result,
  type SchoolId,
  type Student,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  Clock,
  ConsentAnswerRepository,
  ConsentRequestRepository,
  IdGenerator,
  SchoolRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

export interface ConsentGateDeps {
  readonly schools: SchoolRepository;
  readonly consentRequests: ConsentRequestRepository;
  readonly consentAnswers: ConsentAnswerRepository;
}

type Family = Pick<Student, 'id' | 'classId'>;

/** What a school's consent rules allow for each student, read once for many students. */
export interface ConsentGate {
  readonly rules: ConsentRules;
  /** Whether the student's link and live games open. */
  opensFor(student: Family): boolean;
  /** Whether the AI may work on the student's schoolwork. */
  aiAllowedFor(student: Family): boolean;
}

/** The school's rules and its families' answers; nothing is read while both rules are off. */
export async function consentGate(deps: ConsentGateDeps, schoolId: SchoolId): Promise<ConsentGate> {
  const rules = (await deps.schools.findById(schoolId))?.consent ?? defaultConsentRules;
  if (!rules.studentLinks && rules.aiUse === 'off') {
    return { rules, opensFor: () => true, aiAllowedFor: () => true };
  }
  const requests = await deps.consentRequests.listBySchool(schoolId);
  const answers = await deps.consentAnswers.listBySchool(schoolId);
  const { aiUse } = rules;
  return {
    rules,
    opensFor: (student) =>
      !rules.studentLinks || familyAgrees('opt_in', 'data_consent', student, requests, answers),
    aiAllowedFor: (student) =>
      aiUse === 'off' || familyAgrees(aiUse, 'ai_use', student, requests, answers),
  };
}

const isAiUseRule = (value: string): value is AiUseRule =>
  (aiUseRules as readonly string[]).includes(value);

/** Whoever runs the school sets what families must agree to first. A change is recorded. */
export class SetConsentRules {
  constructor(
    private readonly deps: {
      readonly schools: SchoolRepository;
      readonly subscriptions: SubscriptionRepository;
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly studentLinks: boolean;
    readonly aiUse: string;
  }): Promise<Result<ConsentRules, UseCaseError>> {
    const { actor } = input;
    if (!(await new SchoolManagementPolicy(this.deps).allows(actor, actor.schoolId))) {
      return fail('forbidden');
    }
    if (!isAiUseRule(input.aiUse)) return invalid('aiUse', 'not_allowed');
    const school = await this.deps.schools.findById(actor.schoolId);
    if (school === null) return fail('not_found');
    const rules: ConsentRules = { studentLinks: input.studentLinks, aiUse: input.aiUse };
    if (
      rules.studentLinks === school.consent.studentLinks &&
      rules.aiUse === school.consent.aiUse
    ) {
      return ok(rules);
    }
    await this.deps.schools.save(setConsentRules(school, rules));
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: actor.schoolId,
      actorId: actor.id,
      action: 'consent_rules_changed',
      targetId: null,
      at: this.deps.clock.now(),
      review: null,
      count: null,
      classId: null,
    });
    return ok(rules);
  }
}
