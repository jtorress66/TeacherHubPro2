import type { AdmissionSettings, Application, ApplicationId, SchoolId } from '@thp/domain';
import type { AdmissionSettingsRepository, ApplicationRepository } from '@thp/ports';

export class InMemoryAdmissionSettingsRepository implements AdmissionSettingsRepository {
  private readonly bySchool = new Map<string, AdmissionSettings>();

  find(schoolId: SchoolId): Promise<AdmissionSettings | null> {
    return Promise.resolve(this.bySchool.get(schoolId) ?? null);
  }

  findByCode(code: string): Promise<AdmissionSettings | null> {
    return Promise.resolve([...this.bySchool.values()].find((s) => s.code === code) ?? null);
  }

  save(settings: AdmissionSettings): Promise<void> {
    this.bySchool.set(settings.schoolId, settings);
    return Promise.resolve();
  }
}

export class InMemoryApplicationRepository implements ApplicationRepository {
  private readonly applications = new Map<string, Application>();

  save(application: Application): Promise<void> {
    this.applications.set(application.id, application);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: ApplicationId): Promise<Application | null> {
    const found = this.applications.get(id);
    return Promise.resolve(found?.schoolId === schoolId ? found : null);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly Application[]> {
    return Promise.resolve(
      [...this.applications.values()]
        .filter((a) => a.schoolId === schoolId)
        .sort(
          (a, b) => b.submittedAt.getTime() - a.submittedAt.getTime() || a.id.localeCompare(b.id),
        ),
    );
  }

  listExpired(declinedBefore: Date, enrolledBefore: Date): Promise<readonly Application[]> {
    return Promise.resolve(
      [...this.applications.values()].filter(
        (a) =>
          (a.enrolledAt !== null && a.enrolledAt < enrolledBefore) ||
          (a.enrolledAt === null &&
            a.status === 'declined' &&
            a.decidedAt !== null &&
            a.decidedAt < declinedBefore),
      ),
    );
  }

  remove(schoolId: SchoolId, id: ApplicationId): Promise<void> {
    if (this.applications.get(id)?.schoolId === schoolId) this.applications.delete(id);
    return Promise.resolve();
  }
}
