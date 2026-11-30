import { describe, expect, it } from 'vitest';
import { rateRules, type ClassId, type SchoolDocumentId, type User } from '@thp/domain';
import {
  AddStudent,
  CountReturnsToReview,
  CreateClass,
  DeleteSchoolDocument,
  DeleteStudent,
  GetDocumentReturns,
  IssuePortalLink,
  ListSchoolDocuments,
  OpenFamilyPortal,
  OpenReturnedForm,
  OpenSchoolDocument,
  PostSchoolDocument,
  ReadFamilyDocument,
  ReviewReturnedForm,
  UploadReturnedForm,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const pdf = new TextEncoder().encode('%PDF-1.7 packet');
const photo = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 7, 7]);

/** The owner runs the school (Ciencias 5: Ana, Ben, Cara); a colleague teaches Arte 3 (Dani). */
async function school() {
  const world = makeWorld();
  const owner = await gradedClass(world);
  const teacher = colleagueOf(owner.actor);
  await world.users.save({ ...teacher, name: 'Rosa Vega' });
  const art = valueOf(
    await new CreateClass(world).execute({ actor: teacher, details: { name: 'Arte 3' } }),
  );
  const dani = valueOf(
    await new AddStudent(world).execute({
      actor: teacher,
      classId: art.id,
      details: { firstName: 'Dani', lastName: 'Ortiz' },
    }),
  );
  return { world, owner: owner.actor, teacher, science: owner.cls, art, ana: owner.ana, dani };
}

/** Posts a document, then moves the clock on so the next one is newer. */
async function post(
  world: World,
  actor: User,
  classId: ClassId | null,
  title: string,
  mustReturn = true,
) {
  const posted = await new PostSchoolDocument(world).execute({
    actor,
    classId,
    title,
    fileName: `${title}.pdf`,
    bytes: pdf,
    mustReturn,
  });
  world.clock.advanceBy(60_000);
  return posted;
}

async function linkFor(world: World, actor: User, classId: ClassId, studentId: string) {
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({ actor, classId, studentId: studentId as never }),
  );
  return url.split('/p/')[1] ?? '';
}

const upload = (world: World, token: string, documentId: SchoolDocumentId, bytes = photo) =>
  new UploadReturnedForm(world).execute({ token, documentId, fileName: 'signed.jpg', bytes });

describe('posting documents', () => {
  it('lets whoever runs the school post for everyone, and a teacher only for their class', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Enrollment packet'));
    expect(packet).toMatchObject({ classId: null, title: 'Enrollment packet', mustReturn: true });
    expect((await s.world.files.get(packet.key)).ok).toBe(true);

    expect((await post(s.world, s.teacher, s.art.id, 'Field trip slip')).ok).toBe(true);
    expect(await post(s.world, s.teacher, null, 'Mine')).toEqual(forbidden);
    expect(await post(s.world, s.teacher, s.science.id, 'Not mine')).toEqual(forbidden);
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await post(s.world, other.user, s.science.id, 'Theirs')).toEqual(notFound);
  });

  it('shows staff what they may see, and who may delete or check returns', async () => {
    const s = await school();
    valueOf(await post(s.world, s.owner, null, 'Handbook', false));
    valueOf(await post(s.world, s.owner, s.science.id, 'Science slip'));
    valueOf(await post(s.world, s.teacher, s.art.id, 'Art slip'));

    const forTeacher = await new ListSchoolDocuments(s.world).execute({ actor: s.teacher });
    expect(forTeacher.canPostToSchool).toBe(false);
    expect(
      forTeacher.documents.map((row) => [
        row.document.title,
        row.className,
        row.canRemove,
        row.canSeeReturns,
      ]),
    ).toEqual([
      ['Art slip', 'Arte 3', true, true],
      ['Handbook', null, false, false],
    ]);
    const forOwner = await new ListSchoolDocuments(s.world).execute({ actor: s.owner });
    expect(forOwner.documents).toHaveLength(3);
    expect(forOwner.documents.every((row) => row.canRemove && row.canSeeReturns)).toBe(true);
  });

  it('opens a document for staff who can see it, and never another school’s', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const opened = valueOf(
      await new OpenSchoolDocument(s.world).execute({ actor: s.teacher, documentId: packet.id }),
    );
    expect(opened).toMatchObject({ fileName: 'Packet.pdf', file: { bytes: pdf } });
    const other = await signedUp(s.world, 'other@school.edu');
    expect(
      await new OpenSchoolDocument(s.world).execute({ actor: other.user, documentId: packet.id }),
    ).toEqual(notFound);
  });
});

describe('families send forms back', () => {
  it('shows a family the school’s and their class’s documents, and takes a signed photo', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Enrollment packet'));
    const slip = valueOf(await post(s.world, s.teacher, s.art.id, 'Art slip'));
    valueOf(await post(s.world, s.owner, s.science.id, 'Science slip'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    const portal = async () =>
      valueOf(await new OpenFamilyPortal(s.world).execute({ token, timeZone: 'UTC' }));

    expect((await portal()).documents.map((row) => [row.document.title, row.latest])).toEqual([
      ['Art slip', null],
      ['Enrollment packet', null],
    ]);
    const sent = valueOf(await upload(s.world, token, slip.id));
    expect(sent).toMatchObject({
      studentId: s.dani.id,
      status: 'received',
      contentType: 'image/jpeg',
    });
    expect((await portal()).documents[0]?.latest?.status).toBe('received');

    const read = valueOf(
      await new ReadFamilyDocument(s.world).execute({ token, documentId: packet.id }),
    );
    expect(read.fileName).toBe('Enrollment packet.pdf');
  });

  it('refuses another class’s document, one that is not to be returned, a bad file or link', async () => {
    const s = await school();
    const science = valueOf(await post(s.world, s.owner, s.science.id, 'Science slip'));
    const handbook = valueOf(await post(s.world, s.owner, null, 'Handbook', false));
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);

    expect(await upload(s.world, token, science.id)).toEqual(notFound);
    expect(
      await new ReadFamilyDocument(s.world).execute({ token, documentId: science.id }),
    ).toEqual(notFound);
    expect(await upload(s.world, token, handbook.id)).toEqual(forbidden);
    expect(await upload(s.world, token, packet.id, new Uint8Array([0x50, 0x4b, 3, 4]))).toEqual({
      ok: false,
      error: { field: 'file', code: 'not_allowed' },
    });
    expect(await upload(s.world, 'wrong', packet.id)).toEqual(notFound);
  });

  it('limits how many files one family link sends in a day', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    for (let i = 0; i < rateRules.familyUpload.limit; i += 1) {
      valueOf(await upload(s.world, token, packet.id));
    }
    expect(await upload(s.world, token, packet.id)).toEqual({
      ok: false,
      error: { code: 'rate_limited' },
    });
  });
});

describe('checking returns', () => {
  it('lists every student with their newest return; only whoever may see returns', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const slip = valueOf(await post(s.world, s.teacher, s.art.id, 'Art slip'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    valueOf(await upload(s.world, token, packet.id));
    s.world.clock.advanceBy(60_000);
    const newest = valueOf(await upload(s.world, token, packet.id));

    const returns = valueOf(
      await new GetDocumentReturns(s.world).execute({ actor: s.owner, documentId: packet.id }),
    );
    expect(
      returns.rows.map((row) => [row.student.firstName, row.className, row.latest?.id ?? null]),
    ).toEqual([
      ['Dani', 'Arte 3', newest.id],
      ['Ben', 'Ciencias 5', null],
      ['Cara', 'Ciencias 5', null],
      ['Ana', 'Ciencias 5', null],
    ]);
    expect(
      await new GetDocumentReturns(s.world).execute({ actor: s.teacher, documentId: packet.id }),
    ).toEqual(forbidden);
    const slipReturns = valueOf(
      await new GetDocumentReturns(s.world).execute({ actor: s.teacher, documentId: slip.id }),
    );
    expect(slipReturns.rows.map((row) => row.student.firstName)).toEqual(['Dani']);
  });

  it('approves or sends back a return; the family sees it; staff opening it is logged', async () => {
    const s = await school();
    const slip = valueOf(await post(s.world, s.teacher, s.art.id, 'Art slip'));
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    const signedSlip = valueOf(await upload(s.world, token, slip.id));
    const signedPacket = valueOf(await upload(s.world, token, packet.id));

    expect(await new CountReturnsToReview(s.world).execute({ actor: s.owner })).toBe(2);
    expect(await new CountReturnsToReview(s.world).execute({ actor: s.teacher })).toBe(1);

    const review = (
      actor: User,
      returnId: typeof signedSlip.id,
      decision: 'approved' | 'changes_requested',
      note = '',
    ) => new ReviewReturnedForm(s.world).execute({ actor, returnId, decision, note });
    expect(await review(s.teacher, signedPacket.id, 'approved')).toEqual(forbidden);
    valueOf(await review(s.teacher, signedSlip.id, 'approved'));
    valueOf(await review(s.owner, signedPacket.id, 'changes_requested', 'Sign page 2'));

    const portal = valueOf(await new OpenFamilyPortal(s.world).execute({ token, timeZone: 'UTC' }));
    expect(portal.documents.map((row) => [row.latest?.status, row.latest?.note])).toEqual([
      ['changes_requested', 'Sign page 2'],
      ['approved', null],
    ]);
    expect(await new CountReturnsToReview(s.world).execute({ actor: s.owner })).toBe(0);

    const opened = valueOf(
      await new OpenReturnedForm(s.world).execute({ actor: s.teacher, returnId: signedSlip.id }),
    );
    expect(opened.file.bytes).toEqual(photo);
    expect(
      await new OpenReturnedForm(s.world).execute({ actor: s.teacher, returnId: signedPacket.id }),
    ).toEqual(forbidden);
    const logged = await s.world.auditLog.listForSchool(s.owner.schoolId, 50);
    expect(logged.filter((e) => e.action === 'returned_form_opened')).toHaveLength(1);
  });
});

describe('clean-up', () => {
  it('deletes a document with every return and file', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    const sent = valueOf(await upload(s.world, token, packet.id));
    expect(
      await new DeleteSchoolDocument(s.world).execute({ actor: s.teacher, documentId: packet.id }),
    ).toEqual(forbidden);
    valueOf(
      await new DeleteSchoolDocument(s.world).execute({ actor: s.owner, documentId: packet.id }),
    );
    expect(await s.world.schoolDocuments.find(s.owner.schoolId, packet.id)).toBeNull();
    expect(await s.world.returnedForms.find(s.owner.schoolId, sent.id)).toBeNull();
    expect((await s.world.files.get(packet.key)).ok).toBe(false);
    expect((await s.world.files.get(sent.key)).ok).toBe(false);
  });

  it('deletes a removed student’s returned files', async () => {
    const s = await school();
    const packet = valueOf(await post(s.world, s.owner, null, 'Packet'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    const sent = valueOf(await upload(s.world, token, packet.id));
    valueOf(await new DeleteStudent(s.world).execute({ actor: s.teacher, studentId: s.dani.id }));
    expect(await s.world.returnedForms.find(s.owner.schoolId, sent.id)).toBeNull();
    expect((await s.world.files.get(sent.key)).ok).toBe(false);
  });
});
