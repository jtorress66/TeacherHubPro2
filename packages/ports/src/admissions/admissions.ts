import type { AdmissionSettings, Application, ApplicationId, SchoolId } from '@thp/domain';

/** Each school's online application settings, and the link code that finds them. */
export interface AdmissionSettingsRepository {
  find(schoolId: SchoolId): Promise<AdmissionSettings | null>;
  /** The settings behind a public link; null for an unknown code. */
  findByCode(code: string): Promise<AdmissionSettings | null>;
  /** Adds or replaces the school's settings. */
  save(settings: AdmissionSettings): Promise<void>;
}

/** The applications families sent a school. */
export interface ApplicationRepository {
  /** Adds the application or replaces the one with the same ID. */
  save(application: Application): Promise<void>;
  find(schoolId: SchoolId, id: ApplicationId): Promise<Application | null>;
  /** Newest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly Application[]>;
  remove(schoolId: SchoolId, id: ApplicationId): Promise<void>;
  /**
   * Every school's applications that are due to be deleted: declined before `declinedBefore`, or
   * enrolled before `enrolledBefore`.
   */
  listExpired(declinedBefore: Date, enrolledBefore: Date): Promise<readonly Application[]>;
}
