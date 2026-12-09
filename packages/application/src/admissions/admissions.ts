import {
  changeApplicationStatus,
  contactsFromGuardians,
  createStudent,
  declinedRetentionDays,
  enrolledRetentionDays,
  err,
  markEnrolled,
  type Class,
  type ClassId,
  type Student,
  type StudentId,
  createAdmissionSettings,
  createApplication,
  ok,
  parseEmail,
  rateRules,
  type AdmissionGrade,
  type AdmissionSettings,
  type Application,
  type ApplicationForm,
  type ApplicationId,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AdmissionSettingsRepository,
  ApplicationRepository,
  ClassRepository,
  Clock,
  FileStore,
  IdGenerator,
  Mailer,
  MailTemplates,
  RandomTokenGenerator,
  RateLimiter,
  SampleSchoolReader,
  SchoolRepository,
  StoredFile,
  StudentContactsRepository,
  StudentRepository,
  SubscriptionRepository,
  UserRepository,
} from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { schoolIsOpen, type SchoolAccessDeps } from '../accounts/school-access.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

interface PolicyDeps {
  readonly subscriptions: SubscriptionRepository;
}

/** Only whoever runs the school sees and decides applications: they hold minors' details. */
const manages = (deps: PolicyDeps, actor: User): Promise<boolean> =>
  new SchoolManagementPolicy(deps).allows(actor, actor.schoolId);

interface SettingsDeps extends PolicyDeps {
  readonly admissionSettings: AdmissionSettingsRepository;
  readonly tokens: RandomTokenGenerator;
  readonly clock: Clock;
}

/** The school's online application settings (null before they are first saved). */
export class GetAdmissionSetup {
  constructor(private readonly deps: SettingsDeps) {}

  async execute(input: {
    readonly actor: User;
  }): Promise<Result<AdmissionSettings | null, UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    return ok(await this.deps.admissionSettings.find(actor.schoolId));
  }
}

/** Opens or closes applications and chooses what families may apply for. The link stays. */
export class SaveAdmissionSettings {
  constructor(private readonly deps: SettingsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly enabled: boolean;
    readonly grades: readonly string[];
    readonly schoolYears: readonly string[];
    readonly welcome: string;
    readonly welcomeEs?: string;
  }): Promise<Result<AdmissionSettings, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    if (!(await manages(deps, actor))) return fail('forbidden');
    const current = await deps.admissionSettings.find(actor.schoolId);
    const made = createAdmissionSettings({
      schoolId: actor.schoolId,
      enabled: input.enabled,
      code: current?.code ?? deps.tokens.generate(),
      grades: input.grades,
      schoolYears: input.schoolYears,
      welcome: input.welcome,
      welcomeEs: input.welcomeEs ?? null,
      updatedAt: deps.clock.now(),
    });
    if (!made.ok) return made;
    await deps.admissionSettings.save(made.value);
    return ok(made.value);
  }
}

/** A new public link; the old one stops working at once. */
export class NewApplicationLink {
  constructor(private readonly deps: SettingsDeps) {}

  async execute(input: { readonly actor: User }): Promise<Result<AdmissionSettings, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    if (!(await manages(deps, actor))) return fail('forbidden');
    const current = await deps.admissionSettings.find(actor.schoolId);
    if (current === null) return fail('not_found');
    const renewed = { ...current, code: deps.tokens.generate(), updatedAt: deps.clock.now() };
    await deps.admissionSettings.save(renewed);
    return ok(renewed);
  }
}

/** What the public form shows; an unknown or closed link has none. */
export interface ApplicationFormView {
  readonly schoolName: string;
  /** The school's message in English and in Spanish; the page picks one with `welcomeFor`. */
  readonly welcome: string | null;
  readonly welcomeEs: string | null;
  readonly grades: readonly AdmissionGrade[];
  readonly schoolYears: readonly string[];
  /** The school's logo, shown at the top of the form; null when it has none. */
  readonly logoKey: string | null;
}

/** The settings behind an application link: closed when turned off or the school's plan ended. */
async function openSettings(
  deps: SchoolAccessDeps & { readonly admissionSettings: AdmissionSettingsRepository },
  code: string,
): Promise<AdmissionSettings | null> {
  const settings = await deps.admissionSettings.findByCode(code);
  if (settings?.enabled !== true) return null;
  return (await schoolIsOpen(deps, settings.schoolId)) ? settings : null;
}

export class OpenApplicationForm {
  constructor(
    private readonly deps: SchoolAccessDeps & {
      readonly admissionSettings: AdmissionSettingsRepository;
      readonly schools: SchoolRepository;
    },
  ) {}

  async execute(input: {
    readonly code: string;
  }): Promise<Result<ApplicationFormView, UseCaseError>> {
    const settings = await openSettings(this.deps, input.code);
    if (settings === null) return fail('not_found');
    const school = await this.deps.schools.findById(settings.schoolId);
    return ok({
      schoolName: school?.name ?? '',
      welcome: settings.welcome,
      welcomeEs: settings.welcomeEs,
      grades: settings.grades,
      schoolYears: settings.schoolYears,
      logoKey: school?.logoKey ?? null,
    });
  }
}

/** The logo of the school behind an open application link; none for a closed or unknown link. */
export class ReadApplicationSchoolLogo {
  constructor(
    private readonly deps: SchoolAccessDeps & {
      readonly admissionSettings: AdmissionSettingsRepository;
      readonly schools: SchoolRepository;
      readonly files: FileStore;
    },
  ) {}

  async execute(input: {
    readonly code: string;
  }): Promise<Result<StoredFile | null, UseCaseError>> {
    const settings = await openSettings(this.deps, input.code);
    if (settings === null) return fail('not_found');
    const school = await this.deps.schools.findById(settings.schoolId);
    if (school?.logoKey == null) return ok(null);
    const file = await this.deps.files.get(school.logoKey);
    return ok(file.ok ? file.value : null);
  }
}

/**
 * A family sends an application from the school's public link. Robots that fill the hidden trap
 * field are told it went through, and nothing is kept. Emails say only that it arrived.
 */
export class SubmitApplication {
  constructor(
    private readonly deps: PolicyDeps &
      SchoolAccessDeps & {
        readonly admissionSettings: AdmissionSettingsRepository;
        readonly applications: ApplicationRepository;
        readonly schools: SchoolRepository;
        readonly users: UserRepository;
        readonly sampleSchools: SampleSchoolReader;
        readonly rateLimiter: RateLimiter;
        readonly mailer: Mailer;
        readonly mailTemplates: MailTemplates;
        readonly ids: IdGenerator;
        readonly clock: Clock;
        readonly appUrl: string;
      },
  ) {}

  async execute(input: {
    readonly code: string;
    /** The sender's network address; null when unknown (local runs). */
    readonly address: string | null;
    readonly language: string;
    /** A field people never see; only robots fill it. */
    readonly trap: string;
    readonly form: ApplicationForm;
  }): Promise<Result<{ readonly received: true }, UseCaseError>> {
    const { deps } = this;
    const settings = await openSettings(deps, input.code);
    if (settings === null) return fail('not_found');
    if (input.trap.trim() !== '') return ok({ received: true });
    const at = deps.clock.now();
    const made = createApplication({
      id: deps.ids.next() as ApplicationId,
      settings,
      form: input.form,
      language: input.language,
      submittedAt: at,
    });
    if (!made.ok) return made;
    if (input.address !== null) {
      const key = `admission:${input.address}`;
      if (!(await deps.rateLimiter.hit({ key, ...rateRules.admissionAddress, at }))) {
        return fail('rate_limited');
      }
    }
    const schoolKey = `admission-school:${settings.schoolId}`;
    if (!(await deps.rateLimiter.hit({ key: schoolKey, ...rateRules.admissionSchool, at }))) {
      return fail('rate_limited');
    }
    await deps.applications.save(made.value);
    await this.notify(made.value);
    return ok({ received: true });
  }

  /** The family hears it arrived; whoever runs the school hears there is a new one. */
  private async notify(application: Application): Promise<void> {
    const { deps } = this;
    if ((await deps.sampleSchools.find(application.schoolId)) !== null) return;
    const school = await deps.schools.findById(application.schoolId);
    const schoolName = school?.name ?? '';
    const family = parseEmail('to', application.guardians[0]?.email ?? '');
    if (family.ok) {
      await deps.mailer.send({
        to: family.value,
        ...deps.mailTemplates.applicationReceived({ language: application.language, schoolName }),
      });
    }
    const owner = (await findSchoolSubscription(deps.subscriptions, application.schoolId))?.ownerId;
    const staff = (await deps.users.listBySchool(application.schoolId)).filter(
      (user) => user.role === 'school_admin' || user.id === owner,
    );
    for (const user of staff) {
      await deps.mailer.send({
        to: user.email,
        ...deps.mailTemplates.applicationNotice({
          language: user.language,
          schoolName,
          url: `${deps.appUrl}/${user.language}/app/applications/${application.id}`,
        }),
      });
    }
  }
}

interface ReviewDeps extends PolicyDeps {
  readonly applications: ApplicationRepository;
}

/** The school's applications, newest first. */
export class ListApplications {
  constructor(private readonly deps: ReviewDeps) {}

  async execute(input: {
    readonly actor: User;
  }): Promise<Result<readonly Application[], UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    return ok(await this.deps.applications.listBySchool(actor.schoolId));
  }
}

async function findApplication(
  deps: ReviewDeps,
  actor: User,
  id: ApplicationId,
): Promise<Result<Application, UseCaseError>> {
  const application = await deps.applications.find(actor.schoolId, id);
  if (application === null) return fail('not_found');
  return (await manages(deps, actor)) ? ok(application) : fail('forbidden');
}

export class GetApplication {
  constructor(private readonly deps: ReviewDeps) {}

  execute(input: {
    readonly actor: User;
    readonly applicationId: ApplicationId;
  }): Promise<Result<Application, UseCaseError>> {
    return findApplication(this.deps, input.actor, input.applicationId);
  }
}

/** Moves an application along (in review, accepted, declined) and keeps the school's notes. */
export class UpdateApplication {
  constructor(private readonly deps: ReviewDeps & { readonly clock: Clock }) {}

  async execute(input: {
    readonly actor: User;
    readonly applicationId: ApplicationId;
    readonly status: string;
    readonly staffNotes: string;
  }): Promise<Result<Application, UseCaseError>> {
    const found = await findApplication(this.deps, input.actor, input.applicationId);
    if (!found.ok) return found;
    const changed = changeApplicationStatus(
      found.value,
      input.status,
      input.staffNotes,
      this.deps.clock.now(),
    );
    if (!changed.ok) return changed;
    await this.deps.applications.save(changed.value);
    return ok(changed.value);
  }
}

/** New applications waiting, for whoever runs the school (0 for everyone else). */
export class CountNewApplications {
  constructor(private readonly deps: ReviewDeps) {}

  async execute(input: { readonly actor: User }): Promise<number> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return 0;
    const applications = await this.deps.applications.listBySchool(actor.schoolId);
    return applications.filter((a) => a.status === 'new').length;
  }
}

/**
 * Adds an accepted application's children to class rosters, each to the class chosen for them
 * (null leaves that child out). They get the first guardian's email and the family's language,
 * so the family's portal, documents and messages work at once. An application enrolls once.
 */
export class EnrollApplicant {
  constructor(
    private readonly deps: ReviewDeps & {
      readonly classes: ClassRepository;
      readonly students: StudentRepository;
      readonly studentContacts: StudentContactsRepository;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly applicationId: ApplicationId;
    /** One per child, in the application's order: the class to join, or null. */
    readonly placements: readonly (ClassId | null)[];
  }): Promise<Result<readonly Student[], UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const found = await findApplication(deps, actor, input.applicationId);
    if (!found.ok) return found;
    const application = found.value;
    const enrolled = markEnrolled(application, deps.clock.now());
    if (!enrolled.ok) return enrolled;
    if (!input.placements.some((classId) => classId !== null)) {
      return err({ field: 'placements', code: 'required' });
    }
    const guardian = application.guardians[0];
    const students: Student[] = [];
    for (const [index, child] of application.students.entries()) {
      const classId = input.placements[index] ?? null;
      if (classId === null) continue;
      const cls = await deps.classes.findById(actor.schoolId, classId);
      if (cls === null) return fail('not_found');
      if (cls.archivedAt !== null) return fail('class_archived');
      const made = createStudent({
        id: deps.ids.next() as StudentId,
        schoolId: actor.schoolId,
        classId: cls.id,
        firstName: child.firstName,
        lastName: child.lastName,
        parentEmail: guardian?.email ?? null,
        familyLanguage: application.language,
      });
      if (!made.ok) return made;
      students.push(made.value);
    }
    for (const student of students) {
      await deps.students.save(student);
      await deps.studentContacts.save(
        contactsFromGuardians({
          schoolId: student.schoolId,
          studentId: student.id,
          guardians: application.guardians,
          updatedAt: enrolled.value.enrolledAt ?? deps.clock.now(),
        }),
      );
    }
    await deps.applications.save(enrolled.value);
    return ok(students);
  }
}

/** The school's open classes, for whoever runs it to place accepted children in. */
export class ListEnrollmentClasses {
  constructor(private readonly deps: ReviewDeps & { readonly classes: ClassRepository }) {}

  async execute(input: { readonly actor: User }): Promise<Result<readonly Class[], UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    return ok(await this.deps.classes.listBySchool(actor.schoolId, { includeArchived: false }));
  }
}

/** Deletes an application now, for whoever runs the school. */
export class DeleteApplication {
  constructor(private readonly deps: ReviewDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly applicationId: ApplicationId;
  }): Promise<Result<true, UseCaseError>> {
    const found = await findApplication(this.deps, input.actor, input.applicationId);
    if (!found.ok) return found;
    await this.deps.applications.remove(found.value.schoolId, found.value.id);
    return ok(true);
  }
}

const dayMs = 86_400_000;

/**
 * The worker's daily clean-up: deletes every school's applications declined more than 180 days
 * ago, or enrolled more than a year ago. Returns how many it deleted.
 */
export class EraseExpiredApplications {
  constructor(
    private readonly deps: { readonly applications: ApplicationRepository; readonly clock: Clock },
  ) {}

  async execute(): Promise<number> {
    const now = this.deps.clock.now().getTime();
    const expired = await this.deps.applications.listExpired(
      new Date(now - declinedRetentionDays * dayMs),
      new Date(now - enrolledRetentionDays * dayMs),
    );
    for (const application of expired) {
      await this.deps.applications.remove(application.schoolId, application.id);
    }
    return expired.length;
  }
}
