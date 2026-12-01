import type { Kysely } from 'kysely';
import {
  admissionGrades,
  applicationStatuses,
  type AdmissionSettings,
  type Application,
  type ApplicationId,
  type Language,
  type SchoolId,
} from '@thp/domain';
import type { AdmissionSettingsRepository, ApplicationRepository } from '@thp/ports';
import { oneOf, readJson, toJson } from '../mappers/columns.ts';
import type { AdmissionSettingsTable, ApplicationsTable, Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

type SettingsRow = Omit<AdmissionSettingsTable, 'grades' | 'school_years'> & {
  grades: unknown;
  school_years: unknown;
};

const toSettings = (row: SettingsRow): AdmissionSettings => ({
  schoolId: row.school_id as SchoolId,
  enabled: row.enabled,
  code: row.code,
  grades: (readJson(row.grades) as unknown[]).map((g) =>
    oneOf(admissionGrades, g, 'admission_settings.grades'),
  ),
  schoolYears: readJson(row.school_years) as string[],
  welcome: row.welcome,
  welcomeEs: row.welcome_es,
  updatedAt: row.updated_at,
});

export class PostgresAdmissionSettingsRepository implements AdmissionSettingsRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId): Promise<AdmissionSettings | null> {
    const row = await this.db
      .selectFrom('admission_settings')
      .selectAll()
      .where('school_id', '=', schoolId)
      .executeTakeFirst();
    return row === undefined ? null : toSettings(row);
  }

  async findByCode(code: string): Promise<AdmissionSettings | null> {
    const row = await this.db
      .selectFrom('admission_settings')
      .selectAll()
      .where('code', '=', code)
      .executeTakeFirst();
    return row === undefined ? null : toSettings(row);
  }

  async save(settings: AdmissionSettings): Promise<void> {
    const row = {
      school_id: settings.schoolId,
      enabled: settings.enabled,
      code: settings.code,
      grades: toJson(settings.grades),
      school_years: toJson(settings.schoolYears),
      welcome: settings.welcome,
      welcome_es: settings.welcomeEs,
      updated_at: settings.updatedAt,
    };
    await this.db
      .insertInto('admission_settings')
      .values(row)
      .onConflict((oc) => oc.column('school_id').doUpdateSet(row))
      .execute();
  }
}

/** The family's answers, kept together in one jsonb column. */
type Answers = Pick<
  Application,
  'guardians' | 'address' | 'students' | 'heardFrom' | 'heardDetails' | 'notes'
>;

type ApplicationRow = Omit<ApplicationsTable, 'answers'> & { answers: unknown };

const toApplication = (row: ApplicationRow): Application => {
  const answers = readJson(row.answers) as Answers;
  return {
    id: row.id as ApplicationId,
    schoolId: row.school_id as SchoolId,
    status: oneOf(applicationStatuses, row.status, 'applications.status'),
    guardians: answers.guardians,
    address: answers.address,
    students: answers.students,
    heardFrom: answers.heardFrom,
    heardDetails: answers.heardDetails,
    notes: answers.notes,
    language: row.language as Language,
    submittedAt: row.submitted_at,
    decidedAt: row.decided_at,
    staffNotes: row.staff_notes,
    enrolledAt: row.enrolled_at,
  };
};

export class PostgresApplicationRepository implements ApplicationRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(application: Application): Promise<void> {
    const answers: Answers = {
      guardians: application.guardians,
      address: application.address,
      students: application.students,
      heardFrom: application.heardFrom,
      heardDetails: application.heardDetails,
      notes: application.notes,
    };
    return upsert(this.db, 'applications', {
      id: application.id,
      school_id: application.schoolId,
      status: application.status,
      answers: toJson(answers),
      language: application.language,
      submitted_at: application.submittedAt,
      decided_at: application.decidedAt,
      staff_notes: application.staffNotes,
      enrolled_at: application.enrolledAt,
    });
  }

  async find(schoolId: SchoolId, id: ApplicationId): Promise<Application | null> {
    const row = await this.db
      .selectFrom('applications')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toApplication(row);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly Application[]> {
    const rows = await this.db
      .selectFrom('applications')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('submitted_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(toApplication);
  }

  async listExpired(declinedBefore: Date, enrolledBefore: Date): Promise<readonly Application[]> {
    const rows = await this.db
      .selectFrom('applications')
      .selectAll()
      .where((eb) =>
        eb.or([
          eb('enrolled_at', '<', enrolledBefore),
          eb.and([
            eb('enrolled_at', 'is', null),
            eb('status', '=', 'declined'),
            eb('decided_at', '<', declinedBefore),
          ]),
        ]),
      )
      .execute();
    return rows.map(toApplication);
  }

  async remove(schoolId: SchoolId, id: ApplicationId): Promise<void> {
    await this.db
      .deleteFrom('applications')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }
}
