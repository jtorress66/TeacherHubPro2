import { describe, expect, it } from 'vitest';
import {
  activateSubscription,
  issuePasswordToken,
  type ClassId,
  type StudentId,
  type LessonPlanId,
  type PasswordTokenId,
  type PresentationId,
  type SchoolId,
  type SubscriptionId,
  type UserId,
} from '@thp/domain';
import type {
  ClassRepository,
  LessonPlanRepository,
  PasswordTokenRepository,
  PlatformStats,
  PresentationRepository,
  SchoolDirectory,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
  UserDirectory,
  UserRepository,
} from '@thp/ports';
import {
  aClass,
  aLessonPlan,
  aPresentation,
  aSchool,
  aStudent,
  aSubscription,
  aUser,
} from '../fixtures.ts';

/** The admin ports with the repositories a test writes its own rows through. */
export interface AdminSetup {
  readonly schoolDirectory: SchoolDirectory;
  readonly userDirectory: UserDirectory;
  readonly platformStats: PlatformStats;
  readonly passwordTokens: PasswordTokenRepository;
  readonly schools: SchoolRepository;
  readonly users: UserRepository;
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly lessonPlans: LessonPlanRepository;
  readonly presentations: PresentationRepository;
  readonly subscriptions: SubscriptionRepository;
}

const schoolA = 'adm-school-a' as SchoolId;
const schoolB = 'adm-school-b' as SchoolId;

async function seed(setup: AdminSetup) {
  await setup.schools.save(aSchool({ id: schoolA, name: 'Alpha School' }));
  await setup.schools.save(aSchool({ id: schoolB, name: 'Beta School' }));
  const ana = aUser({
    id: 'adm-ana' as UserId,
    schoolId: schoolA,
    email: 'ana@alpha.edu',
    name: 'Ana Rivera',
  });
  const ben = aUser({
    id: 'adm-ben' as UserId,
    schoolId: schoolA,
    email: 'ben@alpha.edu',
    name: 'Ben Ortiz',
    role: 'school_admin',
  });
  const cruz = aUser({
    id: 'adm-cruz' as UserId,
    schoolId: schoolB,
    email: 'cruz@beta.edu',
    name: 'Cruz Vega',
    role: 'super_admin',
  });
  for (const user of [ana, ben, cruz]) await setup.users.save(user);
  return { ana, ben, cruz };
}

/** Shared suites for the super admin ports. Each test writes its own rows (no parents needed). */
export function adminContract(name: string, make: () => AdminSetup): void {
  describe(`${name} (SchoolDirectory)`, () => {
    it('lists every school by name', async () => {
      const setup = make();
      await seed(setup);
      expect((await setup.schoolDirectory.listAll()).map((s) => s.name)).toEqual([
        'Alpha School',
        'Beta School',
      ]);
    });

    it('deletes only a school nobody belongs to', async () => {
      const setup = make();
      await seed(setup);
      const empty = 'adm-school-c' as SchoolId;
      await setup.schools.save(aSchool({ id: empty, name: 'Empty' }));
      expect(await setup.schoolDirectory.delete(schoolA)).toBe('in_use');
      expect(await setup.schoolDirectory.delete(empty)).toBe('deleted');
      expect(await setup.schools.findById(empty)).toBeNull();
      expect(await setup.schoolDirectory.delete(empty)).toBe('not_found');
    });
  });

  describe(`${name} (UserDirectory)`, () => {
    it('finds users across schools by school and by part of a name or email', async () => {
      const setup = make();
      const { ana, ben, cruz } = await seed(setup);
      const ids = async (query: Parameters<UserDirectory['search']>[0]) =>
        (await setup.userDirectory.search(query)).map((u) => u.id).sort();
      expect(await ids({ limit: 10 })).toEqual([ana.id, ben.id, cruz.id].sort());
      expect(await ids({ schoolId: schoolA, limit: 10 })).toEqual([ana.id, ben.id].sort());
      expect(await ids({ text: 'RIVERA', limit: 10 })).toEqual([ana.id]);
      expect(await ids({ text: '@beta', limit: 10 })).toEqual([cruz.id]);
      expect(await setup.userDirectory.search({ limit: 1 })).toHaveLength(1);
    });

    it('counts users by role', async () => {
      const setup = make();
      await seed(setup);
      expect(await setup.userDirectory.countByRole('super_admin')).toBe(1);
      expect(await setup.userDirectory.countByRole('teacher')).toBe(1);
    });

    it('lists the users with a role', async () => {
      const setup = make();
      const seeded = await seed(setup);
      const supers = await setup.userDirectory.listByRole('super_admin');
      expect(supers).toHaveLength(1);
      expect(supers[0]?.role).toBe('super_admin');
      expect(Object.values(seeded).map((u) => u.id)).toContain(supers[0]?.id);
    });

    it('deletes a user with their own plans, but not one a class or subscription names', async () => {
      const setup = make();
      const { ana, ben } = await seed(setup);
      await setup.lessonPlans.save(
        aLessonPlan({ id: 'adm-plan' as LessonPlanId, schoolId: schoolA, teacherId: ana.id }),
      );
      await setup.classes.save(
        aClass({ id: 'adm-class' as ClassId, schoolId: schoolA, teacherId: ben.id }),
      );

      expect(await setup.userDirectory.delete(ben.id)).toBe('in_use');
      expect(await setup.users.findById(schoolA, ben.id)).not.toBeNull();
      expect(await setup.userDirectory.delete(ana.id)).toBe('deleted');
      expect(await setup.users.findById(schoolA, ana.id)).toBeNull();
      expect(await setup.lessonPlans.findById(schoolA, 'adm-plan' as LessonPlanId)).toBeNull();
      expect(await setup.userDirectory.delete(ana.id)).toBe('not_found');

      const owner = aUser({ id: 'adm-owner' as UserId, schoolId: schoolB, email: 'o@beta.edu' });
      await setup.users.save(owner);
      await setup.subscriptions.save(aSubscription({ schoolId: schoolB, ownerId: owner.id }));
      expect(await setup.userDirectory.delete(owner.id)).toBe('in_use');
    });

    it('moves a user to another school with their own plans', async () => {
      const setup = make();
      const { ana } = await seed(setup);
      await setup.lessonPlans.save(
        aLessonPlan({ id: 'adm-plan-2' as LessonPlanId, schoolId: schoolA, teacherId: ana.id }),
      );
      await setup.userDirectory.moveToSchool(ana.id, schoolB);
      expect((await setup.users.findById(schoolB, ana.id))?.schoolId).toBe(schoolB);
      expect(
        await setup.lessonPlans.findById(schoolB, 'adm-plan-2' as LessonPlanId),
      ).not.toBeNull();
      expect(await setup.lessonPlans.findById(schoolA, 'adm-plan-2' as LessonPlanId)).toBeNull();
    });

    it('moves their presentations without the classes, which stay in the old school', async () => {
      const setup = make();
      const { ana } = await seed(setup);
      const cls = aClass({ id: 'adm-class-3' as ClassId, schoolId: schoolA });
      await setup.classes.save({ ...cls, teacherId: ana.id });
      const id = 'adm-deck' as PresentationId;
      const deck = { id, schoolId: schoolA, teacherId: ana.id, standards: ['4.N.1.1'] };
      await setup.presentations.save(aPresentation({ ...deck, classIds: [cls.id] }));
      await setup.userDirectory.moveToSchool(ana.id, schoolB);
      expect(await setup.presentations.findById(schoolB, id)).toMatchObject({
        standards: ['4.N.1.1'],
        classIds: [],
      });
      expect(await setup.presentations.listByClass(schoolA, cls.id)).toEqual([]);
    });
  });

  describe(`${name} (PlatformStats)`, () => {
    it('counts schools, users by role, classes and students, also per school', async () => {
      const setup = make();
      const { ana } = await seed(setup);
      const cls = aClass({ id: 'adm-class-2' as ClassId, schoolId: schoolA, teacherId: ana.id });
      await setup.classes.save(cls);
      await setup.students.save(
        aStudent({ id: 'adm-st' as StudentId, schoolId: schoolA, classId: cls.id }),
      );

      const counts = await setup.platformStats.counts();
      expect(counts).toMatchObject({
        schools: 2,
        users: { teacher: 1, school_admin: 1, super_admin: 1 },
        classes: 1,
        students: 1,
        lessonPlans: 0,
      });
      expect(counts.perSchool).toEqual(
        expect.arrayContaining([
          { schoolId: schoolA, users: 2, classes: 1, students: 1 },
          { schoolId: schoolB, users: 1, classes: 0, students: 0 },
        ]),
      );
    });
  });

  describe(`${name} (PlatformStats: closed schools)`, () => {
    it('finds the schools whose trial or plan has ended, never one with a super admin', async () => {
      const setup = make();
      const { ana } = await seed(setup);
      const schoolC = 'adm-school-c' as SchoolId;
      const schoolD = 'adm-school-d' as SchoolId;
      await setup.schools.save(aSchool({ id: schoolC, name: 'Gamma School' }));
      await setup.schools.save(aSchool({ id: schoolD, name: 'Delta School' }));
      const start = new Date('2026-09-01T00:00:00Z');
      // Alpha: a 7-day trial. Beta: no subscription, but a super admin. Gamma: nothing.
      await setup.subscriptions.save(
        aSubscription({
          id: 'adm-sub-a' as SubscriptionId,
          schoolId: schoolA,
          ownerId: ana.id,
          now: start,
        }),
      );
      // Delta: an old trial, then a paid plan running to December.
      const oldTrial = aSubscription({
        id: 'adm-sub-d1' as SubscriptionId,
        schoolId: schoolD,
        ownerId: ana.id,
        now: start,
      });
      await setup.subscriptions.save(oldTrial);
      const paid = activateSubscription(
        { ...oldTrial, id: 'adm-sub-d2' as SubscriptionId },
        { currentPeriodEnd: new Date('2026-12-01T00:00:00Z') },
      );
      if (!paid.ok) throw new Error('could not pay');
      await setup.subscriptions.save(paid.value);

      const closedOn = async (date: string) =>
        [...(await setup.platformStats.closedSchoolIds(new Date(date)))].sort();
      expect(await closedOn('2026-09-03T00:00:00Z')).toEqual([schoolC]);
      expect(await closedOn('2026-09-09T00:00:00Z')).toEqual([schoolA, schoolC]);
    });
  });

  describe(`${name} (PlatformStats: owner emails)`, () => {
    it("gives the email of whoever started each school's trial, leaving out schools without one", async () => {
      const setup = make();
      const { ana } = await seed(setup);
      await setup.subscriptions.save(
        aSubscription({
          id: 'adm-sub-owner' as SubscriptionId,
          schoolId: schoolA,
          ownerId: ana.id,
          now: new Date('2026-09-01T00:00:00Z'),
        }),
      );

      expect(await setup.platformStats.ownerEmails()).toEqual([
        { schoolId: schoolA, email: 'ana@alpha.edu' },
      ]);
    });
  });

  describe(`${name} (PasswordTokenRepository)`, () => {
    it('finds a link by its hash, and keeps only the newest one usable', async () => {
      const setup = make();
      const { ana } = await seed(setup);
      const now = new Date('2026-11-05T12:00:00Z');
      const first = issuePasswordToken({
        id: 'adm-t1' as PasswordTokenId,
        userId: ana.id,
        schoolId: ana.schoolId,
        tokenHash: 'hash-1',
        purpose: 'welcome',
        now,
      });
      await setup.passwordTokens.save(first);
      expect(await setup.passwordTokens.findByHash('hash-1')).toEqual(first);
      expect(await setup.passwordTokens.findByHash('nope')).toBeNull();

      const later = new Date('2026-11-05T13:00:00Z');
      await setup.passwordTokens.revokeFor(ana.id, later);
      expect((await setup.passwordTokens.findByHash('hash-1'))?.usedAt).toEqual(later);
    });
  });
}
