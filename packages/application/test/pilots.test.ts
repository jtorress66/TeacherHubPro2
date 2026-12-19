import { describe, expect, it } from 'vitest';
import type {
  AttendanceSession,
  AttendanceSessionId,
  LocalDate,
  PilotId,
  PilotInput,
  SchoolId,
  Student,
  User,
} from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  AddStudent,
  CreatePilot,
  DeletePilot,
  FinishPilot,
  GetPilot,
  GetPilots,
  ListAllPilots,
  SetPilotLesson,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld } from './world.ts';

const timeZone = 'America/Puerto_Rico';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const notAllowed = { ok: false, error: { field: 'pilot', code: 'not_allowed' } };

/** The clock starts on 1 September 2026: a pilot from that day to the end of October. */
const pilotInput = (overrides: Partial<PilotInput> = {}): PilotInput => ({
  name: 'Fall pilot',
  startDate: '2026-09-01',
  endDate: '2026-10-31',
  classIds: [],
  goals: [
    { kind: 'completion', target: '90' },
    { kind: 'attendance', target: '' },
  ],
  ...overrides,
});

/** A school with a class of five (Ana, Ben, Cara, Dan, Eva), an admin, a principal and a teacher. */
async function school() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const add = async (firstName: string): Promise<Student> =>
    valueOf(
      await new AddStudent(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        details: { firstName, lastName: 'Rivera' },
      }),
    );
  const students = [setup.ana, setup.ben, setup.cara, await add('Dan'), await add('Eva')];
  const admin = colleagueOf(setup.actor, 'school_admin');
  const principal = colleagueOf(setup.actor, 'principal');
  const teacher = colleagueOf(setup.actor, 'teacher');
  for (const user of [admin, principal, teacher]) await world.users.save(user);
  const create = (actor: User = admin, input: PilotInput = pilotInput()) =>
    new CreatePilot(world).execute({ actor, timeZone, input });
  /** A submitted register on the day, with the first `absent` students absent. */
  const register = async (date: string, absent: number) => {
    const session: AttendanceSession = {
      id: `att-${date}` as AttendanceSessionId,
      schoolId: setup.cls.schoolId,
      classId: setup.cls.id,
      date: date as LocalDate,
      status: 'submitted',
      roster: students.map((s) => s.id),
      records: students.map((s, i) => ({
        studentId: s.id,
        status: i < absent ? 'absent' : 'present',
        minutesLate: null,
        note: null,
      })),
    };
    await world.attendanceSessions.save(session);
  };
  /** Homework due on the day, with the first `missing` students' work missing. */
  const homework = async (title: string, due: string, missing: number) => {
    const work = await setup.assign(title, 'Tareas', 10, due);
    await setup.grade(
      work.id,
      students.map((s, i) =>
        i < missing
          ? { studentId: s.id, status: 'missing' }
          : { studentId: s.id, status: 'graded', score: 9 },
      ),
    );
    return work;
  };
  return { world, ...setup, students, admin, principal, teacher, create, register, homework };
}

describe('setting up a pilot', () => {
  it('lets whoever runs the school set one up, and a principal only view it', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    expect(pilot).toMatchObject({ name: 'Fall pilot', schoolId: s.actor.schoolId });

    const page = valueOf(await new GetPilots(s.world).execute({ actor: s.principal, timeZone }));
    expect(page.canManage).toBe(false);
    expect(page.current?.pilot.id).toBe(pilot.id);
    expect(await new GetPilots(s.world).isOpenTo(s.principal)).toBe(true);
    expect(await s.create(s.principal)).toEqual(forbidden);
    const ref = { actor: s.principal, pilotId: pilot.id, timeZone };
    expect(await new FinishPilot(s.world).execute(ref)).toEqual(forbidden);
    expect(await new DeletePilot(s.world).execute(ref)).toEqual(forbidden);
    expect(await new SetPilotLesson(s.world).execute({ ...ref, lesson: 'Mine' })).toEqual(
      forbidden,
    );
    expect(
      valueOf(await new GetPilots(s.world).execute({ actor: s.admin, timeZone })).canManage,
    ).toBe(true);
  });

  it('is closed to teachers', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    expect(await new GetPilots(s.world).isOpenTo(s.teacher)).toBe(false);
    expect(await new GetPilots(s.world).execute({ actor: s.teacher, timeZone })).toEqual(forbidden);
    expect(
      await new GetPilot(s.world).execute({ actor: s.teacher, pilotId: pilot.id, timeZone }),
    ).toEqual(forbidden);
    expect(await s.create(s.teacher)).toEqual(forbidden);
  });

  it('runs one pilot at a time, and another once it has finished', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    expect(await s.create()).toEqual(notAllowed);
    valueOf(
      await new FinishPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    );
    valueOf(await s.create(s.admin, pilotInput({ name: 'Second pilot' })));
  });

  it("takes only the school's own classes", async () => {
    const s = await school();
    const other = await gradedClass(s.world, 'other@else.edu');
    expect(await s.create(s.admin, pilotInput({ classIds: [other.cls.id] }))).toEqual({
      ok: false,
      error: { field: 'classIds', code: 'not_allowed' },
    });
    valueOf(await s.create(s.admin, pilotInput({ classIds: [s.cls.id] })));
  });
});

describe('measuring a pilot', () => {
  it('shows the goals so far against as many days before the start, by class', async () => {
    const s = await school();
    await s.register('2026-08-28', 1);
    await s.register('2026-09-03', 0);
    await s.homework('Before', '2026-08-28', 2);
    await s.homework('During', '2026-09-03', 0);
    const pilot = valueOf(await s.create());
    advanceDays(s.world, 5);

    const view = valueOf(
      await new GetPilot(s.world).execute({ actor: s.principal, pilotId: pilot.id, timeZone }),
    );
    expect(view.status).toBe('running');
    expect(view.periods).toEqual({
      before: { from: '2026-08-26', to: '2026-08-31' },
      after: { from: '2026-09-01', to: '2026-09-06' },
    });
    expect(view.classes).toEqual([{ id: s.cls.id, name: s.cls.name, teacher: s.actor.name }]);
    expect(view.measures).toEqual([
      { kind: 'completion', target: 90, before: 60, after: 100, change: 40, met: true },
      { kind: 'attendance', target: null, before: 80, after: 100, change: 20, met: null },
    ]);
    // Counts only: no student's name anywhere in what the page receives.
    for (const student of s.students) {
      expect(JSON.stringify(view)).not.toContain(student.lastName);
    }
  });

  it('has nothing to measure before the start, and cannot finish then', async () => {
    const s = await school();
    const pilot = valueOf(
      await s.create(s.admin, pilotInput({ startDate: '2026-09-10', endDate: '2026-10-31' })),
    );
    const view = valueOf(
      await new GetPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    );
    expect(view).toMatchObject({ status: 'upcoming', periods: null, measures: null });
    expect(view.classes.map((c) => c.id)).toEqual([s.cls.id]);
    expect(
      await new FinishPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    ).toEqual(notAllowed);
  });

  it('freezes the report on Finish, so a later grade change never alters it', async () => {
    const s = await school();
    const during = await s.homework('During', '2026-09-03', 1);
    const pilot = valueOf(await s.create());
    advanceDays(s.world, 5);
    const finished = valueOf(
      await new FinishPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    );
    expect(finished.report?.measures[0]).toMatchObject({ kind: 'completion', after: 80 });

    await s.grade(
      during.id,
      s.students.map((st) => ({ studentId: st.id, status: 'graded', score: 10 })),
    );
    const view = valueOf(
      await new GetPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    );
    expect(view.status).toBe('finished');
    expect(view.measures?.[0]).toMatchObject({ kind: 'completion', after: 80 });
    expect(
      await new FinishPilot(s.world).execute({ actor: s.admin, pilotId: pilot.id, timeZone }),
    ).toEqual(notAllowed);
  });

  it('finishes by itself after its end date, measured to that date', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    advanceDays(s.world, 70);
    const page = valueOf(await new GetPilots(s.world).execute({ actor: s.principal, timeZone }));
    expect(page.current).toBeNull();
    expect(page.finished.map((p) => p.id)).toEqual([pilot.id]);
    expect(page.finished[0]?.report?.after).toEqual({ from: '2026-09-01', to: '2026-10-31' });
    valueOf(
      await s.create(s.admin, pilotInput({ startDate: '2026-11-10', endDate: '2027-01-10' })),
    );
  });

  it('takes "what we learned" once finished, and can be deleted', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    const ref = { actor: s.admin, pilotId: pilot.id, timeZone };
    expect(await new SetPilotLesson(s.world).execute({ ...ref, lesson: 'Soon' })).toEqual({
      ok: false,
      error: { field: 'lesson', code: 'not_allowed' },
    });
    valueOf(await new FinishPilot(s.world).execute(ref));
    const noted = valueOf(
      await new SetPilotLesson(s.world).execute({ ...ref, lesson: 'Short quizzes helped.' }),
    );
    expect(noted.lesson).toBe('Short quizzes helped.');
    valueOf(await new DeletePilot(s.world).execute(ref));
    expect(await new GetPilot(s.world).execute(ref)).toEqual(notFound);
  });
});

describe("another school's pilots", () => {
  it('are out of reach', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    const stranger = aUser({
      id: 'stranger' as User['id'],
      schoolId: 'school-elsewhere' as SchoolId,
      email: 'admin@elsewhere.edu',
      role: 'school_admin',
    });
    await s.world.users.save(stranger);
    const ref = { actor: stranger, pilotId: pilot.id, timeZone };
    expect(await new GetPilot(s.world).execute(ref)).toEqual(notFound);
    expect(await new FinishPilot(s.world).execute(ref)).toEqual(notFound);
    expect(await new SetPilotLesson(s.world).execute({ ...ref, lesson: 'x' })).toEqual(notFound);
    expect(await new DeletePilot(s.world).execute(ref)).toEqual(notFound);
    const theirs = valueOf(await new GetPilots(s.world).execute({ actor: stranger, timeZone }));
    expect(theirs.current).toBeNull();
    expect(await new GetPilot(s.world).execute({ ...ref, pilotId: 'nope' as PilotId })).toEqual(
      notFound,
    );
  });

  it('are listed for the super admin only, with their school', async () => {
    const s = await school();
    const pilot = valueOf(await s.create());
    const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin', email: 'owner@thp.app' });
    const rows = valueOf(await new ListAllPilots(s.world).execute({ actor: owner }));
    expect(rows.map((r) => [r.pilot.id, r.school?.id])).toEqual([[pilot.id, s.actor.schoolId]]);
    expect(await new ListAllPilots(s.world).execute({ actor: s.admin })).toEqual(forbidden);
    const ref = { pilotId: pilot.id, timeZone, schoolId: s.actor.schoolId };
    const report = valueOf(await new GetPilot(s.world).execute({ ...ref, actor: owner }));
    expect(report.pilot.id).toBe(pilot.id);
    expect(report.schoolName).toBe((await s.world.schools.findById(s.actor.schoolId))?.name);
    expect(report.schoolName).not.toBe('');
    // Naming another school changes nothing for anyone else.
    const stranger = aUser({
      id: 'stranger' as User['id'],
      schoolId: 'school-elsewhere' as SchoolId,
      role: 'school_admin',
    });
    expect(await new GetPilot(s.world).execute({ ...ref, actor: stranger })).toEqual(notFound);
  });
});
