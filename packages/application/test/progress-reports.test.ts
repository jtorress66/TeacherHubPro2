import { describe, expect, it } from 'vitest';
import { type ClassId, type StudentId, type User } from '@thp/domain';
import {
  DeleteStudent,
  GetProgressBatch,
  IssuePortalLink,
  ListProgressBatches,
  OpenFamilyPortal,
  RemindProgressFamilies,
  SaveReportCardComment,
  SendProgressReports,
  SignProgressReport,
  UpdateStudent,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

/** Ciencias 5 (Ana, Ben, Cara) with a graded test for Ana and a comment, as the teacher left it. */
async function classroom() {
  const world = makeWorld();
  const room = await gradedClass(world);
  const test = await room.assign('Examen', 'Exámenes', 50);
  await room.grade(test.id, [{ studentId: room.ana.id, status: 'graded', score: 45 }]);
  await new SaveReportCardComment(world).execute({
    actor: room.actor,
    classId: room.cls.id,
    studentId: room.ana.id,
    text: 'Muy aplicada.',
  });
  return { world, ...room };
}

const send = (world: World, actor: User, classId: ClassId, title = 'Progreso del trimestre') =>
  new SendProgressReports(world).execute({ actor, classId, title });

async function tokenFor(world: World, actor: User, classId: ClassId, studentId: StudentId) {
  const { url } = valueOf(await new IssuePortalLink(world).execute({ actor, classId, studentId }));
  return url.split('/p/')[1] ?? '';
}

const portalOf = async (world: World, token: string) =>
  valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'America/Puerto_Rico' }))
    .progressReports;

describe('sending progress reports', () => {
  it("sends each student's family a copy of their report card as it is now", async () => {
    const room = await classroom();

    const sent = valueOf(await send(room.world, room.actor, room.cls.id));

    expect(sent.sent).toBe(3);
    const token = await tokenFor(room.world, room.actor, room.cls.id, room.ana.id);
    const [report] = await portalOf(room.world, token);
    expect(report).toMatchObject({
      title: 'Progreso del trimestre',
      signedName: null,
      snapshot: {
        className: 'Ciencias 5',
        categories: [{ name: 'Exámenes', percentage: 90 }],
        overall: 90,
        letter: 'A',
        comment: 'Muy aplicada.',
      },
    });

    // A grade changed later does not change what the family was sent.
    const quiz = await room.assign('Prueba', 'Exámenes', 10);
    await room.grade(quiz.id, [{ studentId: room.ana.id, status: 'graded', score: 1 }]);
    expect((await portalOf(room.world, token))[0]?.snapshot.overall).toBe(90);
  });

  it('needs a title, and lets only the class teacher or whoever runs the school send', async () => {
    const room = await classroom();
    const colleague = colleagueOf(room.actor);

    expect(await send(room.world, room.actor, room.cls.id, ' ')).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
    expect(await send(room.world, colleague, room.cls.id)).toEqual(forbidden);
  });

  it("never reaches another school's class", async () => {
    const room = await classroom();
    const { user: stranger } = await signedUp(room.world, 'stranger@other.edu');

    expect(await send(room.world, stranger, room.cls.id)).toEqual(notFound);
    const sent = valueOf(await send(room.world, room.actor, room.cls.id));
    expect(
      await new GetProgressBatch(room.world).execute({
        actor: stranger,
        classId: room.cls.id,
        batchId: sent.batchId,
      }),
    ).toEqual(notFound);
  });
});

describe('families sign', () => {
  it("signs once with the family's typed name, and the teacher sees who has signed", async () => {
    const room = await classroom();
    const { batchId } = valueOf(await send(room.world, room.actor, room.cls.id));
    const token = await tokenFor(room.world, room.actor, room.cls.id, room.ana.id);
    const [report] = await portalOf(room.world, token);
    if (report === undefined) throw new Error('no report');

    const signed = await new SignProgressReport(room.world).execute({
      token,
      reportId: report.id,
      signedName: 'Laura Zayas',
    });
    expect(signed.ok).toBe(true);
    expect(
      await new SignProgressReport(room.world).execute({
        token,
        reportId: report.id,
        signedName: 'Laura Zayas',
      }),
    ).toEqual({ ok: false, error: { code: 'already_signed' } });

    const batch = valueOf(
      await new GetProgressBatch(room.world).execute({
        actor: room.actor,
        classId: room.cls.id,
        batchId,
      }),
    );
    expect(batch.title).toBe('Progreso del trimestre');
    expect(batch.rows.map((r) => [r.student.firstName, r.report.signedName])).toEqual([
      ['Ben', null],
      ['Cara', null],
      ['Ana', 'Laura Zayas'],
    ]);
    const batches = valueOf(
      await new ListProgressBatches(room.world).execute({
        actor: room.actor,
        classId: room.cls.id,
      }),
    );
    expect(batches).toEqual([
      expect.objectContaining({ batchId, title: 'Progreso del trimestre', signed: 1, waiting: 2 }),
    ]);
  });

  it("cannot sign another student's report, nor sign with a blank name", async () => {
    const room = await classroom();
    await send(room.world, room.actor, room.cls.id);
    const anaToken = await tokenFor(room.world, room.actor, room.cls.id, room.ana.id);
    const benToken = await tokenFor(room.world, room.actor, room.cls.id, room.ben.id);
    const [benReport] = await portalOf(room.world, benToken);
    if (benReport === undefined) throw new Error('no report');

    expect(
      await new SignProgressReport(room.world).execute({
        token: anaToken,
        reportId: benReport.id,
        signedName: 'Laura Zayas',
      }),
    ).toEqual(notFound);

    // A blank name is no signature.
    expect(
      await new SignProgressReport(room.world).execute({
        token: benToken,
        reportId: benReport.id,
        signedName: ' ',
      }),
    ).toEqual({ ok: false, error: { field: 'signedName', code: 'required' } });
  });
});

describe('reminding families', () => {
  it('emails a fresh link to each family still waiting that has an email', async () => {
    const room = await classroom();
    valueOf(
      await new UpdateStudent(room.world).execute({
        actor: room.actor,
        studentId: room.ben.id,
        details: { ...room.ben, parentEmail: 'acosta@family.test' },
      }),
    );
    const { batchId } = valueOf(await send(room.world, room.actor, room.cls.id));

    const reminded = valueOf(
      await new RemindProgressFamilies(room.world).execute({
        actor: room.actor,
        classId: room.cls.id,
        batchId,
      }),
    );

    expect(reminded).toEqual({ sent: 1, noEmail: 2 });
    expect(room.world.mailer.outbox.map((m) => m.to)).toContain('acosta@family.test');
  });
});

describe('deleting a student', () => {
  it('removes their progress reports with them', async () => {
    const room = await classroom();
    const { batchId } = valueOf(await send(room.world, room.actor, room.cls.id));

    valueOf(
      await new DeleteStudent(room.world).execute({ actor: room.actor, studentId: room.ana.id }),
    );

    const batch = valueOf(
      await new GetProgressBatch(room.world).execute({
        actor: room.actor,
        classId: room.cls.id,
        batchId,
      }),
    );
    expect(batch.rows.map((r) => r.student.firstName)).toEqual(['Ben', 'Cara']);
    expect(await room.world.progressReports.listByStudent(room.ana.schoolId, room.ana.id)).toEqual(
      [],
    );
  });
});
