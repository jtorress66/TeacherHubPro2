import { describe, expect, it } from 'vitest';
import { rateRules, startSampleSchool, type StudentId, type User } from '@thp/domain';
import {
  AddStudent,
  CountUnreadFamilyMessages,
  CreateClass,
  DeleteStudent,
  GetFamilyConversation,
  IssuePortalLink,
  ListFamilyConversations,
  ReadFamilyMessages,
  ReplyToFamily,
  SendFamilyMessage,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

/** The owner runs the school; a colleague teaches Arte 3 (Dani, whose family has an email). */
async function school() {
  const world = makeWorld();
  const owner = await gradedClass(world);
  const teacher = { ...colleagueOf(owner.actor), name: 'Rosa Vega', language: 'en' as const };
  await world.users.save(teacher);
  const art = valueOf(
    await new CreateClass(world).execute({ actor: teacher, details: { name: 'Arte 3' } }),
  );
  const dani = valueOf(
    await new AddStudent(world).execute({
      actor: teacher,
      classId: art.id,
      details: {
        firstName: 'Dani',
        lastName: 'Ortiz',
        parentEmail: 'ortiz@example.com',
        familyLanguage: 'es',
      },
    }),
  );
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({
      actor: teacher,
      classId: art.id,
      studentId: dani.id,
    }),
  );
  return { world, owner: owner.actor, teacher, art, dani, token: url.split('/p/')[1] ?? '' };
}

const send = (world: World, token: string, body: string) =>
  new SendFamilyMessage(world).execute({ token, body });
const reply = (world: World, actor: User, studentId: StudentId, body: string) =>
  new ReplyToFamily(world).execute({ actor, studentId, body });

describe('a family writes to the teacher', () => {
  it('saves the message and emails the teacher a notice without its text', async () => {
    const s = await school();
    const sent = valueOf(await send(s.world, s.token, 'Dani will be late tomorrow.'));
    expect(sent).toMatchObject({ studentId: s.dani.id, classId: s.art.id, from: 'family' });

    const [mail] = s.world.mailer.outbox;
    expect(mail?.to).toBe(s.teacher.email);
    expect(mail?.text).toContain('Arte 3');
    expect(mail?.text).toContain(`https://app.teacherhub.test/en/app/messages/${s.dani.id}`);
    expect(mail?.text).not.toContain('late tomorrow');
    expect(mail?.text).not.toContain('Dani');
  });

  it('refuses an unusable link, an empty message, and too many in a day', async () => {
    const s = await school();
    expect(await send(s.world, 'wrong', 'Hi')).toEqual(notFound);
    expect(await send(s.world, s.token, ' ')).toEqual({
      ok: false,
      error: { field: 'body', code: 'required' },
    });
    for (let i = 0; i < rateRules.familyMessage.limit; i += 1) {
      valueOf(await send(s.world, s.token, `Message ${String(i)}`));
    }
    expect(await send(s.world, s.token, 'One more')).toEqual({
      ok: false,
      error: { code: 'rate_limited' },
    });
  });

  it('sends no email from a sample school', async () => {
    const s = await school();
    await s.world.sampleSchools.save(
      startSampleSchool({ schoolId: s.owner.schoolId, now: s.world.clock.now() }),
    );
    valueOf(await send(s.world, s.token, 'Hello'));
    valueOf(await reply(s.world, s.teacher, s.dani.id, 'Hi!'));
    expect(s.world.mailer.outbox).toEqual([]);
  });
});

describe('the teacher reads and replies', () => {
  it('lists conversations with unread counts, and opening one marks it read', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'First'));
    valueOf(await send(s.world, s.token, 'Second'));
    expect(await new CountUnreadFamilyMessages(s.world).execute({ actor: s.teacher })).toBe(2);

    const list = await new ListFamilyConversations(s.world).execute({ actor: s.teacher });
    expect(
      list.map((row) => [row.student.firstName, row.className, row.unread, row.last.body]),
    ).toEqual([['Dani', 'Arte 3', 2, 'Second']]);

    const conversation = valueOf(
      await new GetFamilyConversation(s.world).execute({ actor: s.teacher, studentId: s.dani.id }),
    );
    expect(conversation.canReply).toBe(true);
    expect(conversation.messages.map((m) => m.body)).toEqual(['First', 'Second']);
    expect(await new CountUnreadFamilyMessages(s.world).execute({ actor: s.teacher })).toBe(0);
  });

  it('replies, and emails the family a notice in their language, without the text', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'Question'));
    s.world.mailer.outbox.length = 0;
    valueOf(await reply(s.world, s.teacher, s.dani.id, 'See you at 3 pm.'));
    const seen = valueOf(
      await new GetFamilyConversation(s.world).execute({ actor: s.owner, studentId: s.dani.id }),
    );
    expect(seen.authorNames).toEqual({ [s.teacher.id]: 'Rosa Vega' });

    const [mail] = s.world.mailer.outbox;
    expect(mail?.to).toBe('ortiz@example.com');
    expect(mail?.subject).toMatch(/^\[es\]/u);
    expect(mail?.text).not.toContain('3 pm');
  });

  it('lets whoever runs the school read, but not reply or mark as read', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'Hello'));
    const read = valueOf(
      await new GetFamilyConversation(s.world).execute({ actor: s.owner, studentId: s.dani.id }),
    );
    expect(read.canReply).toBe(false);
    expect(read.authorNames).toEqual({});
    expect(await reply(s.world, s.owner, s.dani.id, 'Admin here')).toEqual(forbidden);
    expect(await new CountUnreadFamilyMessages(s.world).execute({ actor: s.teacher })).toBe(1);
    expect(
      (await new ListFamilyConversations(s.world).execute({ actor: s.owner })).map(
        (row) => row.student.firstName,
      ),
    ).toEqual(['Dani']);
  });

  it('keeps conversations from other teachers and other schools', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'Hello'));
    const another = { ...colleagueOf(s.owner, 'teacher'), id: 'other-teacher' as User['id'] };
    expect(
      await new GetFamilyConversation(s.world).execute({ actor: another, studentId: s.dani.id }),
    ).toEqual(forbidden);
    expect(await new ListFamilyConversations(s.world).execute({ actor: another })).toEqual([]);
    const other = await signedUp(s.world, 'other@school.edu');
    expect(
      await new GetFamilyConversation(s.world).execute({ actor: other.user, studentId: s.dani.id }),
    ).toEqual(notFound);
  });
});

describe('the family reads the conversation', () => {
  it('sees the teacher’s replies, the new ones marked, and then read', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'Question'));
    valueOf(await reply(s.world, s.teacher, s.dani.id, 'Answer'));

    const first = valueOf(await new ReadFamilyMessages(s.world).execute({ token: s.token }));
    expect(first.map((m) => [m.from, m.body, m.isNew])).toEqual([
      ['family', 'Question', false],
      ['staff', 'Answer', true],
    ]);
    const again = valueOf(await new ReadFamilyMessages(s.world).execute({ token: s.token }));
    expect(again.map((m) => m.isNew)).toEqual([false, false]);
    expect(await new ReadFamilyMessages(s.world).execute({ token: 'wrong' })).toEqual(notFound);
  });

  it('loses the conversation when the student is deleted', async () => {
    const s = await school();
    valueOf(await send(s.world, s.token, 'Hello'));
    valueOf(await new DeleteStudent(s.world).execute({ actor: s.teacher, studentId: s.dani.id }));
    expect(await s.world.familyMessages.listByStudent(s.owner.schoolId, s.dani.id)).toEqual([]);
  });
});
