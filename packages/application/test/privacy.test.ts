import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '@thp/domain';
import { aSupportPlan, aUser } from '@thp/testing';
import {
  ChangeUserRole,
  CreateGoal,
  GetLearningProfile,
  GetReportCards,
  GetSchoolLearning,
  GetStudent360,
  ListActivity,
  ListGrowth,
  ListRecordViews,
  ListSchoolNames,
  ListSchoolUsers,
  ListSupportPlans,
  mayViewSchool,
  SetConsentRules,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld } from './world.ts';

const timeZone = 'America/Puerto_Rico';
const forbidden = { ok: false, error: { code: 'forbidden' } };

/** A school with a teacher's class (Ana, Ben, Cara), an admin and a principal. */
async function school() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const admin = colleagueOf(setup.actor, 'school_admin');
  const principal = colleagueOf(setup.actor, 'principal');
  await world.users.save({ ...admin, name: 'Rosa Admin' });
  await world.users.save({ ...principal, name: 'Pat Principal' });
  await world.users.save({ ...setup.actor, name: 'Tina Teacher' });
  const ref = { actor: setup.actor, classId: setup.cls.id, studentId: setup.ana.id };
  return { world, ...setup, admin, principal, ref };
}

describe('logging who opens a student record', () => {
  it('logs a teacher opening a student record once a day, and again the next day', async () => {
    const s = await school();
    valueOf(await new GetStudent360(s.world).execute({ ...s.ref, timeZone }));
    valueOf(await new GetStudent360(s.world).execute({ ...s.ref, timeZone }));
    valueOf(await new GetLearningProfile(s.world).execute(s.ref));
    expect(s.world.recordViews.all()).toHaveLength(1);
    expect(s.world.recordViews.all()[0]).toMatchObject({
      schoolId: s.actor.schoolId,
      viewerId: s.actor.id,
      studentId: s.ana.id,
      classId: s.cls.id,
      kind: 'student_record',
    });

    advanceDays(s.world, 1);
    valueOf(await new GetLearningProfile(s.world).execute(s.ref));
    expect(s.world.recordViews.all().map((v) => v.kind)).toEqual([
      'student_record',
      'learning_profile',
    ]);
  });

  it('logs every student on the report cards opened', async () => {
    const s = await school();
    valueOf(
      await new GetReportCards(s.world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentIds: [s.ben.id, s.cara.id],
      }),
    );
    expect(s.world.recordViews.all().map((v) => [v.studentId, v.kind])).toEqual([
      [s.ben.id, 'report_card'],
      [s.cara.id, 'report_card'],
    ]);
  });

  it('logs the students in the support plans listed', async () => {
    const s = await school();
    await s.world.supportPlans.save(
      aSupportPlan({
        schoolId: s.actor.schoolId,
        classId: s.cls.id,
        teacherId: s.actor.id,
        students: [s.cara.id],
        baseline: null,
      }),
    );
    valueOf(
      await new ListSupportPlans(s.world).execute({ actor: s.actor, classId: s.cls.id, timeZone }),
    );
    expect(s.world.recordViews.all().map((v) => [v.studentId, v.kind])).toEqual([
      [s.cara.id, 'support_plans'],
    ]);
  });

  it('logs nothing when the record is refused', async () => {
    const s = await school();
    const other = aUser({ id: 'x' as UserId, schoolId: 'school-9' as SchoolId, email: 'x@x.edu' });
    expect(
      (await new GetStudent360(s.world).execute({ ...s.ref, actor: other, timeZone })).ok,
    ).toBe(false);
    expect(
      (
        await new GetStudent360(s.world).execute({
          ...s.ref,
          actor: colleagueOf(s.actor),
          timeZone,
        })
      ).ok,
    ).toBe(false);
    expect(s.world.recordViews.all()).toEqual([]);
  });
});

describe('ListRecordViews', () => {
  it("shows the school's admins and principal who opened what, by name, newest first", async () => {
    const s = await school();
    valueOf(await new GetStudent360(s.world).execute({ ...s.ref, timeZone }));
    s.world.clock.advanceBy(60_000);
    valueOf(await new GetStudent360(s.world).execute({ ...s.ref, actor: s.admin, timeZone }));

    for (const viewer of [s.admin, s.principal]) {
      const rows = valueOf(await new ListRecordViews(s.world).execute({ actor: viewer }));
      expect(rows.map((r) => [r.viewerName, r.studentName, r.className, r.view.kind])).toEqual([
        ['Rosa Admin', 'Ana Zayas', 'Ciencias 5', 'student_record'],
        ['Tina Teacher', 'Ana Zayas', 'Ciencias 5', 'student_record'],
      ]);
    }
  });

  it('keeps the log from teachers and other schools, and shows it to whoever runs the school', async () => {
    const s = await school();
    valueOf(await new GetStudent360(s.world).execute({ ...s.ref, timeZone }));
    expect(await new ListRecordViews(s.world).execute({ actor: colleagueOf(s.actor) })).toEqual(
      forbidden,
    );
    // The teacher who owns the school's plan runs the school, so they see it.
    expect(valueOf(await new ListRecordViews(s.world).execute({ actor: s.actor }))).toHaveLength(1);
    const elsewhere = aUser({
      id: 'p9' as UserId,
      schoolId: 'school-9' as SchoolId,
      email: 'p9@x.edu',
      role: 'principal',
    });
    expect(valueOf(await new ListRecordViews(s.world).execute({ actor: elsewhere }))).toEqual([]);
  });
});

describe('the principal role', () => {
  it('views the school learning dashboard and the activity log', async () => {
    const s = await school();
    expect(await mayViewSchool(s.world, s.principal)).toBe(true);
    expect(await mayViewSchool(s.world, colleagueOf(s.actor))).toBe(false);
    expect(
      (
        await new GetSchoolLearning(s.world).execute({
          actor: s.principal,
          timeZone,
          since: null,
          filter: { grade: '', subject: '', classId: '' },
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await new ListActivity(s.world).execute({
          actor: s.principal,
          schoolId: s.principal.schoolId,
        })
      ).ok,
    ).toBe(true);
  });

  it('changes nothing a school admin changes', async () => {
    const s = await school();
    expect(await new ListSchoolUsers(s.world).execute({ actor: s.principal })).toEqual(forbidden);
    expect(
      (
        await new ChangeUserRole({ ...s.world, ownerEmail: null }).execute({
          actor: s.principal,
          userId: s.actor.id,
          role: 'school_admin',
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await new SetConsentRules(s.world).execute({
          actor: s.principal,
          studentLinks: false,
          aiUse: 'opt_in',
        })
      ).ok,
    ).toBe(false);
  });

  it("opens no student's record outside their own classes", async () => {
    const s = await school();
    expect(
      (await new GetStudent360(s.world).execute({ ...s.ref, actor: s.principal, timeZone })).ok,
    ).toBe(false);
    expect(s.world.recordViews.all()).toEqual([]);
  });

  it("never sees a teacher's growth coach", async () => {
    const s = await school();
    valueOf(
      await new CreateGoal(s.world).execute({
        actor: s.actor,
        input: { title: 'Ask better questions', focus: 'questioning', targetDate: '' },
      }),
    );
    const theirs = valueOf(await new ListGrowth(s.world).execute({ actor: s.principal }));
    expect(theirs.goals).toEqual([]);
  });

  it('can be given by a school admin', async () => {
    const s = await school();
    const teacher = colleagueOf(s.actor);
    await s.world.users.save(teacher);
    valueOf(
      await new ChangeUserRole({ ...s.world, ownerEmail: null }).execute({
        actor: s.admin,
        userId: teacher.id,
        role: 'principal',
      }),
    );
    expect((await s.world.users.findById(s.actor.schoolId, teacher.id))?.role).toBe('principal');
  });
});

describe('ListRecordViews.isOpenTo', () => {
  it('opens the privacy center to admins, principals and the plan owner, never to teachers', async () => {
    const s = await school();
    const open = (actor: typeof s.actor) => new ListRecordViews(s.world).isOpenTo(actor);
    expect(await open(s.admin)).toBe(true);
    expect(await open(s.principal)).toBe(true);
    expect(await open(s.actor)).toBe(true);
    expect(await open(colleagueOf(s.actor))).toBe(false);
  });
});

describe('ListSchoolNames', () => {
  it("gives the school's leaders who's who, so logs show names, and teachers nothing", async () => {
    const s = await school();
    const names = valueOf(await new ListSchoolNames(s.world).execute({ actor: s.principal }));
    expect(names.get(s.actor.id)).toBe('Tina Teacher');
    expect(names.get(s.admin.id)).toBe('Rosa Admin');
    expect(await new ListSchoolNames(s.world).execute({ actor: colleagueOf(s.actor) })).toEqual(
      forbidden,
    );
  });
});
