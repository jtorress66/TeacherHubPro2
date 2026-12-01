import { describe, expect, it } from 'vitest';
import {
  changeApplicationStatus,
  createAdmissionSettings,
  createApplication,
  markEnrolled,
  type AdmissionSettings,
  type ApplicationForm,
  type ApplicationId,
  type SchoolId,
} from '@thp/domain';
import type { AdmissionSettingsRepository, ApplicationRepository } from '@thp/ports';

/** Uses the shared fixtures: school-a, and school-b as another school. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12));

function settings(schoolId: SchoolId, code: string): AdmissionSettings {
  const made = createAdmissionSettings({
    schoolId,
    enabled: true,
    code,
    grades: ['PK', 'K'],
    schoolYears: ['2027-2028'],
    welcome: 'Welcome',
    welcomeEs: 'Bienvenidos',
    updatedAt: day(1),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

const guardian = {
  firstName: 'María',
  middleName: '',
  lastName: 'Rivera',
  email: 'maria@example.com',
  emailConfirm: 'maria@example.com',
  cellPhone: '787-555-0100',
  workPhone: '',
};

const form: ApplicationForm = {
  guardian1: guardian,
  guardian2: {
    ...guardian,
    firstName: 'José',
    email: 'jose@example.com',
    emailConfirm: 'jose@example.com',
  },
  address: {
    street: 'Calle Luna 12',
    city: 'San Juan',
    region: 'PR',
    postalCode: '00901',
    country: 'Puerto Rico',
    homePhone: '787-555-0101',
  },
  students: [
    {
      firstName: 'Luna',
      middleName: '',
      lastName: 'Rivera',
      birthdate: '2021-05-04',
      gender: 'female',
      grade: 'PK',
      schoolYear: '2027-2028',
      currentSchool: '',
      interests: 'Drawing',
    },
  ],
  heardFrom: 'friend',
  heardDetails: '',
  notes: 'Thank you',
  consent: true,
};

function application(id: string, n: number) {
  const made = createApplication({
    id: id as ApplicationId,
    settings: settings(schoolA, 'code-a'),
    form,
    language: 'es',
    submittedAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function admissionSettingsRepositoryContract(
  name: string,
  make: () => AdmissionSettingsRepository,
): void {
  describe(`${name} (AdmissionSettingsRepository contract)`, () => {
    it('keeps each school’s settings and finds them by their link code', async () => {
      const repo = make();
      const a = settings(schoolA, 'code-a');
      await repo.save(a);
      await repo.save(settings(schoolB, 'code-b'));

      expect(await repo.find(schoolA)).toEqual(a);
      expect(await repo.findByCode('code-a')).toEqual(a);
      expect(await repo.findByCode('nope')).toBeNull();
    });

    it('replaces the settings, and an old code stops finding them', async () => {
      const repo = make();
      await repo.save(settings(schoolA, 'old-code'));
      const changed = { ...settings(schoolA, 'new-code'), enabled: false };
      await repo.save(changed);

      expect(await repo.find(schoolA)).toEqual(changed);
      expect(await repo.findByCode('old-code')).toBeNull();
      expect(await repo.findByCode('new-code')).toEqual(changed);
    });
  });
}

export function applicationRepositoryContract(
  name: string,
  make: () => ApplicationRepository,
): void {
  describe(`${name} (ApplicationRepository contract)`, () => {
    it('keeps applications whole, newest first, in their own school only', async () => {
      const repo = make();
      const older = application('app-1', 2);
      const newer = application('app-2', 5);
      await repo.save(older);
      await repo.save(newer);

      expect(await repo.listBySchool(schoolA)).toEqual([newer, older]);
      expect(await repo.find(schoolA, older.id)).toEqual(older);
      expect(await repo.find(schoolB, older.id)).toBeNull();
      expect(await repo.listBySchool(schoolB)).toEqual([]);
    });

    it('finds the applications due to be deleted, in every school', async () => {
      const repo = make();
      const decide = (id: string, status: 'declined' | 'accepted', n: number) => {
        const changed = changeApplicationStatus(application(id, 1), status, '', day(n));
        if (!changed.ok) throw new Error('bad change');
        return changed.value;
      };
      const oldDecline = decide('app-old-decline', 'declined', 2);
      const newDecline = decide('app-new-decline', 'declined', 20);
      const accepted = decide('app-accepted', 'accepted', 2);
      const enrolled = markEnrolled(decide('app-enrolled', 'accepted', 2), day(3));
      if (!enrolled.ok) throw new Error('bad enrol');
      const open = application('app-open', 1);
      for (const a of [oldDecline, newDecline, accepted, enrolled.value, open]) await repo.save(a);

      const due = await repo.listExpired(day(10), day(4));
      expect(due.map((a) => a.id).sort()).toEqual(['app-enrolled', 'app-old-decline']);
      expect((await repo.listExpired(day(10), day(1))).map((a) => a.id)).toEqual([
        'app-old-decline',
      ]);
    });

    it('keeps a status change, and removes an application only in its school', async () => {
      const repo = make();
      const made = application('app-1', 2);
      await repo.save(made);
      const changed = changeApplicationStatus(made, 'accepted', 'Welcome call done', day(6));
      if (!changed.ok) throw new Error('bad change');
      await repo.save(changed.value);
      expect(await repo.find(schoolA, made.id)).toEqual(changed.value);

      await repo.remove(schoolB, made.id);
      expect(await repo.find(schoolA, made.id)).not.toBeNull();
      await repo.remove(schoolA, made.id);
      expect(await repo.find(schoolA, made.id)).toBeNull();
    });
  });
}
