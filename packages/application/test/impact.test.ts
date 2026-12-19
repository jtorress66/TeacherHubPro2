import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  cancelSubscription,
  impactCode,
  impactFingerprintText,
  type AttendanceSession,
  type AttendanceSessionId,
  type ImpactInput,
  type ImpactReportId,
  type LocalDate,
  type SchoolId,
  type Student,
  type User,
} from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  AddStudent,
  DeleteImpactReport,
  GetImpactReport,
  GetImpactReports,
  ListAllImpactReports,
  PreviewImpactReport,
  PublishImpactReport,
  SetImpactInTotals,
  SetImpactSummary,
  ShareImpactReport,
  StopSharingImpactReport,
  ViewSharedImpactReport,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, paidFor } from './world.ts';

const timeZone = 'America/Puerto_Rico';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/**
 * The clock starts on 1 September 2026 and moves to 2 October: a report on September, compared
 * with the 30 days before it.
 */
const september = (overrides: Partial<ImpactInput> = {}): ImpactInput => ({
  title: 'September',
  from: '2026-09-01',
  to: '2026-09-30',
  classIds: [],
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
  await register('2026-08-20', 1);
  await register('2026-09-10', 0);
  const during = await homework('During', '2026-09-10', 1);
  await homework('Before', '2026-08-20', 2);
  advanceDays(world, 31);
  await paidFor(world, setup.cls.schoolId);
  const publish = (actor: User = admin, input: ImpactInput = september()) =>
    new PublishImpactReport(world).execute({ actor, timeZone, input });
  return {
    world,
    ...setup,
    students,
    admin,
    principal,
    teacher,
    during,
    register,
    homework,
    publish,
  };
}

describe('making an impact report', () => {
  it('previews the period beside as many days before it, counts only, for whoever runs the school', async () => {
    const s = await school();
    const content = valueOf(
      await new PreviewImpactReport(s.world).execute({
        actor: s.admin,
        timeZone,
        input: september(),
      }),
    );
    expect(content).toMatchObject({
      title: 'September',
      before: { from: '2026-08-02', to: '2026-08-31' },
      during: { from: '2026-09-01', to: '2026-09-30' },
      everyClass: true,
      classes: [{ id: s.cls.id, name: s.cls.name, teacher: s.actor.name }],
      support: { approved: 0, outcomes: { worked: 0, partly: 0, not_worked: 0 } },
      pilots: [],
    });
    expect(content.schoolName).not.toBe('');
    const byKind = Object.fromEntries(content.measures.map((m) => [m.kind, m]));
    expect(byKind.completion).toMatchObject({ before: 60, after: 80, change: 20, target: null });
    expect(byKind.attendance).toMatchObject({ before: 80, after: 100, change: 20 });
    expect(content.measures.map((m) => m.kind)).toEqual([
      'mastery',
      'completion',
      'attendance',
      'support',
      'time_saved',
    ]);
    for (const student of s.students) {
      expect(JSON.stringify(content)).not.toContain(student.lastName);
    }
  });

  it('refuses a period that has not ended, or one shorter than four weeks', async () => {
    const s = await school();
    const preview = (input: ImpactInput) =>
      new PreviewImpactReport(s.world).execute({ actor: s.admin, timeZone, input });
    expect(await preview(september({ to: '2026-10-30' }))).toEqual({
      ok: false,
      error: { field: 'to', code: 'not_allowed' },
    });
    expect(await preview(september({ from: '2026-09-05' }))).toEqual({
      ok: false,
      error: { field: 'to', code: 'too_short' },
    });
    expect(await s.publish(s.admin, september({ from: '2026-09-05' }))).toEqual({
      ok: false,
      error: { field: 'to', code: 'too_short' },
    });
  });

  it("takes only the school's own classes", async () => {
    const s = await school();
    const other = await gradedClass(s.world, 'other@else.edu');
    expect(await s.publish(s.admin, september({ classIds: [other.cls.id] }))).toEqual({
      ok: false,
      error: { field: 'classIds', code: 'not_allowed' },
    });
    const report = valueOf(await s.publish(s.admin, september({ classIds: [s.cls.id] })));
    expect(report.content.everyClass).toBe(false);
  });

  it('lets a principal view reports but not make, change, share or delete them', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const page = valueOf(
      await new GetImpactReports(s.world).execute({ actor: s.principal, timeZone }),
    );
    expect(page.canManage).toBe(false);
    expect(page.reports.map((r) => r.id)).toEqual([report.id]);
    expect(await new GetImpactReports(s.world).isOpenTo(s.principal)).toBe(true);
    expect(await s.publish(s.principal)).toEqual(forbidden);
    expect(
      await new PreviewImpactReport(s.world).execute({
        actor: s.principal,
        timeZone,
        input: september(),
      }),
    ).toEqual(forbidden);
    const ref = { actor: s.principal, reportId: report.id };
    expect(await new SetImpactSummary(s.world).execute({ ...ref, summary: 'x' })).toEqual(
      forbidden,
    );
    expect(await new SetImpactInTotals(s.world).execute({ ...ref, inTotals: true })).toEqual(
      forbidden,
    );
    expect(await new ShareImpactReport(s.world).execute(ref)).toEqual(forbidden);
    expect(await new StopSharingImpactReport(s.world).execute(ref)).toEqual(forbidden);
    expect(await new DeleteImpactReport(s.world).execute(ref)).toEqual(forbidden);
    const view = valueOf(await new GetImpactReport(s.world).execute(ref));
    expect(view.report.id).toBe(report.id);
    expect(view.canManage).toBe(false);
    expect(
      valueOf(await new GetImpactReport(s.world).execute({ ...ref, actor: s.admin })).canManage,
    ).toBe(true);
  });

  it('is closed to teachers', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    expect(await new GetImpactReports(s.world).isOpenTo(s.teacher)).toBe(false);
    expect(await new GetImpactReports(s.world).execute({ actor: s.teacher, timeZone })).toEqual(
      forbidden,
    );
    expect(
      await new GetImpactReport(s.world).execute({ actor: s.teacher, reportId: report.id }),
    ).toEqual(forbidden);
    expect(await s.publish(s.teacher)).toEqual(forbidden);
  });
});

describe('a published report', () => {
  it('is frozen and sealed: a later grade changes nothing, and its fingerprint checks out', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    expect(report.fingerprint).toBe(sha256(impactFingerprintText(report)));
    await s.grade(
      s.during.id,
      s.students.map((st) => ({ studentId: st.id, status: 'graded', score: 10 })),
    );
    const view = valueOf(
      await new GetImpactReport(s.world).execute({ actor: s.admin, reportId: report.id }),
    );
    expect(view.report.content).toEqual(report.content);
    expect(view.verified).toBe(true);
    expect(view.code).toBe(impactCode(report.fingerprint));
  });

  it('shows as not matching when its stored numbers were changed after publishing', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    await s.world.impactReports.save({
      ...report,
      content: { ...report.content, title: 'Changed later' },
    });
    const view = valueOf(
      await new GetImpactReport(s.world).execute({ actor: s.admin, reportId: report.id }),
    );
    expect(view.verified).toBe(false);
  });

  it("keeps the school's own summary and its choice about the totals", async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const ref = { actor: s.admin, reportId: report.id };
    const summed = valueOf(
      await new SetImpactSummary(s.world).execute({ ...ref, summary: 'Attendance rose.' }),
    );
    expect(summed.summary).toBe('Attendance rose.');
    expect(summed.fingerprint).toBe(report.fingerprint);
    const counted = valueOf(
      await new SetImpactInTotals(s.world).execute({ ...ref, inTotals: true }),
    );
    expect(counted.inTotals).toBe(true);
    const view = valueOf(await new GetImpactReport(s.world).execute(ref));
    expect(view.verified).toBe(true);
  });

  it('can be deleted', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const ref = { actor: s.admin, reportId: report.id };
    valueOf(await new DeleteImpactReport(s.world).execute(ref));
    expect(await new GetImpactReport(s.world).execute(ref)).toEqual(notFound);
  });
});

describe("a report's share link", () => {
  it('opens the frozen report without signing in, kept only as a hash, until it is turned off', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const ref = { actor: s.admin, reportId: report.id };
    const { token, report: shared } = valueOf(await new ShareImpactReport(s.world).execute(ref));
    expect(shared.share?.tokenHash).not.toBe(token);
    expect(JSON.stringify(s.world.impactReports.all())).not.toContain(token);
    const open = valueOf(await new ViewSharedImpactReport(s.world).execute({ token }));
    expect(open.report.content).toEqual(report.content);
    expect(open.verified).toBe(true);
    expect(open.code).toBe(impactCode(report.fingerprint));

    valueOf(await new StopSharingImpactReport(s.world).execute(ref));
    expect(await new ViewSharedImpactReport(s.world).execute({ token })).toEqual(notFound);
  });

  it('stops working when replaced by a new link, and after a year', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const ref = { actor: s.admin, reportId: report.id };
    const first = valueOf(await new ShareImpactReport(s.world).execute(ref));
    const second = valueOf(await new ShareImpactReport(s.world).execute(ref));
    expect(await new ViewSharedImpactReport(s.world).execute({ token: first.token })).toEqual(
      notFound,
    );
    expect((await new ViewSharedImpactReport(s.world).execute({ token: second.token })).ok).toBe(
      true,
    );
    const stored = await s.world.impactReports.findById(s.cls.schoolId, report.id);
    if (stored?.share == null) throw new Error('not shared');
    await s.world.impactReports.save({
      ...stored,
      share: { ...stored.share, expiresAt: new Date(s.world.clock.now().getTime() - 1) },
    });
    expect(await new ViewSharedImpactReport(s.world).execute({ token: second.token })).toEqual(
      notFound,
    );
  });

  it("closes with the school's plan, like every other link", async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const { token } = valueOf(
      await new ShareImpactReport(s.world).execute({ actor: s.admin, reportId: report.id }),
    );
    const [subscription] = await s.world.subscriptions.listBySchool(s.cls.schoolId);
    if (subscription === undefined) throw new Error('no subscription');
    await s.world.subscriptions.save(valueOf(cancelSubscription(subscription)));
    expect(await new ViewSharedImpactReport(s.world).execute({ token })).toEqual({
      ok: false,
      error: { code: 'plan_ended' },
    });
  });

  it('finds nothing for a made-up token', async () => {
    const s = await school();
    expect(await new ViewSharedImpactReport(s.world).execute({ token: 'nope' })).toEqual(notFound);
  });
});

describe("another school's reports", () => {
  it('are out of reach', async () => {
    const s = await school();
    const report = valueOf(await s.publish());
    const stranger = aUser({
      id: 'stranger' as User['id'],
      schoolId: 'school-elsewhere' as SchoolId,
      email: 'admin@elsewhere.edu',
      role: 'school_admin',
    });
    await s.world.users.save(stranger);
    const ref = { actor: stranger, reportId: report.id };
    expect(await new GetImpactReport(s.world).execute(ref)).toEqual(notFound);
    expect(await new SetImpactSummary(s.world).execute({ ...ref, summary: 'x' })).toEqual(notFound);
    expect(await new SetImpactInTotals(s.world).execute({ ...ref, inTotals: true })).toEqual(
      notFound,
    );
    expect(await new ShareImpactReport(s.world).execute(ref)).toEqual(notFound);
    expect(await new StopSharingImpactReport(s.world).execute(ref)).toEqual(notFound);
    expect(await new DeleteImpactReport(s.world).execute(ref)).toEqual(notFound);
    const theirs = valueOf(
      await new GetImpactReports(s.world).execute({ actor: stranger, timeZone }),
    );
    expect(theirs.reports).toEqual([]);
    expect(
      await new GetImpactReport(s.world).execute({
        ...ref,
        reportId: 'nope' as ImpactReportId,
      }),
    ).toEqual(notFound);
  });

  it('are listed for the super admin only, with totals from the schools that agreed', async () => {
    const s = await school();
    const counted = valueOf(await s.publish());
    valueOf(
      await new SetImpactInTotals(s.world).execute({
        actor: s.admin,
        reportId: counted.id,
        inTotals: true,
      }),
    );
    s.world.clock.advanceBy(60_000);
    const kept = valueOf(await s.publish(s.admin, september({ title: 'Not counted' })));
    const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin', email: 'owner@thp.app' });
    const all = valueOf(await new ListAllImpactReports(s.world).execute({ actor: owner }));
    expect(all.rows.map((r) => [r.report.id, r.school?.id])).toEqual([
      [kept.id, s.cls.schoolId],
      [counted.id, s.cls.schoolId],
    ]);
    expect(all.totals.reports).toBe(1);
    expect(all.totals.schools).toBe(1);
    expect(await new ListAllImpactReports(s.world).execute({ actor: s.admin })).toEqual(forbidden);
    const view = valueOf(
      await new GetImpactReport(s.world).execute({
        actor: owner,
        reportId: kept.id,
        schoolId: s.cls.schoolId,
      }),
    );
    expect(view.report.id).toBe(kept.id);
    // The super admin reads another school's report; its controls stay the school's.
    expect(view.canManage).toBe(false);
  });
});
