import {
  invalid,
  isPlaceholderSchoolName,
  markOnboardingStarted,
  ok,
  schoolNameKey,
  schoolNameWithTown,
  updateSchoolDetails,
  type Result,
  type School,
  type SchoolId,
  type User,
  type ValidationError,
} from '@thp/domain';
import type {
  SampleSchoolRepository,
  SchoolNames,
  SchoolRepository,
  SubscriptionRepository,
  UserRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

export interface SchoolNameRules {
  readonly schoolNames: SchoolNames;
  /** "My School" in every language: the name every new account starts with. */
  readonly defaultSchoolNames: readonly string[];
}

/**
 * Whether a school may take a new name: never "My School", and never a name another school uses.
 * Keeping the name it already has is always fine, even if another school shares it.
 */
export async function checkSchoolName(
  rules: SchoolNameRules,
  school: Pick<School, 'id' | 'name'> | null,
  name: string,
): Promise<Result<void, ValidationError>> {
  if (isPlaceholderSchoolName(name, rules.defaultSchoolNames))
    return invalid('name', 'placeholder');
  if (school !== null && schoolNameKey(school.name) === schoolNameKey(name)) return ok(undefined);
  if (await rules.schoolNames.isTaken(name, school?.id ?? ('' as SchoolId))) {
    return invalid('name', 'taken');
  }
  return ok(undefined);
}

export interface NameSchoolDeps extends SchoolNameRules {
  readonly schools: SchoolRepository;
  readonly subscriptions: SubscriptionRepository;
  readonly users: UserRepository;
  readonly sampleSchools: SampleSchoolRepository;
}

/**
 * A new school's first name, asked before anything else. When another school already has the
 * name, the town is added to tell them apart: "Colegio San José (Ponce)".
 */
export class NameSchool {
  private readonly policy: SchoolManagementPolicy;

  constructor(private readonly deps: NameSchoolDeps) {
    this.policy = new SchoolManagementPolicy(deps);
  }

  /** Whether the person must name their school first: it is still "My School" and theirs to name. */
  async isNeeded(actor: User): Promise<boolean> {
    const school = await this.deps.schools.findById(actor.schoolId);
    if (school === null) return false;
    if (!isPlaceholderSchoolName(school.name, this.deps.defaultSchoolNames)) return false;
    if ((await this.deps.sampleSchools.find(school.id)) !== null) return false;
    return this.policy.allows(actor, school.id);
  }

  async execute(input: {
    actor: User;
    name: string;
    town: string;
  }): Promise<Result<School, UseCaseError>> {
    const { actor } = input;
    const school = await this.deps.schools.findById(actor.schoolId);
    if (school === null) return fail('not_found');
    if (!(await this.policy.allows(actor, school.id))) return fail('forbidden');
    if (input.name.trim() === '') return invalid('name', 'required');

    let name = input.name.trim();
    const alone = await checkSchoolName(this.deps, school, name);
    if (!alone.ok && alone.error.code === 'taken') {
      if (input.town.trim() === '') return invalid('town', 'taken');
      name = schoolNameWithTown(name, input.town);
      const withTown = await checkSchoolName(this.deps, school, name);
      if (!withTown.ok) return withTown;
    } else if (!alone.ok) {
      return alone;
    }

    const named = updateSchoolDetails(school, {
      name,
      address: school.address,
      phone: school.phone,
      email: school.email,
    });
    if (!named.ok) return named;
    await this.deps.schools.save(named.value);
    await this.deps.users.save(markOnboardingStarted(actor));
    return ok(named.value);
  }
}
