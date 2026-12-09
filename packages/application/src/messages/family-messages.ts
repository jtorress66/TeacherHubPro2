import {
  createFamilyMessage,
  mayReadConversation,
  mayReplyToFamily,
  ok,
  parseEmail,
  rateRules,
  unreadCount,
  type Class,
  type FamilyMessage,
  type FamilyMessageId,
  type Language,
  type PortalLink,
  type Poster,
  type Result,
  type Student,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  FamilyMessageRepository,
  IdGenerator,
  Mailer,
  MailTemplates,
  PortalLinkRepository,
  RateLimiter,
  SampleSchoolReader,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
  TokenHasher,
  UserRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

interface PolicyDeps {
  readonly subscriptions: SubscriptionRepository;
}

interface ConversationDeps extends PolicyDeps {
  readonly familyMessages: FamilyMessageRepository;
  readonly students: StudentRepository;
  readonly classes: ClassRepository;
}

interface NoticeDeps {
  readonly users: UserRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolReader;
  readonly mailer: Mailer;
  readonly mailTemplates: MailTemplates;
  /** The site's address, for the teacher's link in the notice. */
  readonly appUrl: string;
}

const posterOf = async (deps: PolicyDeps, actor: User): Promise<Poster> => ({
  id: actor.id,
  managesSchool: await new SchoolManagementPolicy(deps).allows(actor, actor.schoolId),
});

/** A student of the actor's school and their class, or not found. */
async function studentAndClass(
  deps: ConversationDeps,
  actor: User,
  studentId: StudentId,
): Promise<Result<{ readonly student: Student; readonly cls: Class }, UseCaseError>> {
  const student = await deps.students.findById(actor.schoolId, studentId);
  if (student === null) return fail('not_found');
  const cls = await deps.classes.findById(actor.schoolId, student.classId);
  return cls === null ? fail('not_found') : ok({ student, cls });
}

/** Sends a notice email; a sample school, or an address that cannot take mail, sends nothing. */
async function notify(
  deps: NoticeDeps,
  schoolId: User['schoolId'],
  address: string | null,
  content: () => { subject: string; html: string; text: string },
): Promise<void> {
  if (address === null || (await deps.sampleSchools.find(schoolId)) !== null) return;
  const to = parseEmail('to', address);
  if (to.ok) await deps.mailer.send({ to: to.value, ...content() });
}

interface FamilyDeps extends FamilyLinkDeps {
  readonly portalLinks: PortalLinkRepository;
  readonly tokenHasher: TokenHasher;
  readonly clock: Clock;
}

async function familyLink(deps: FamilyDeps, token: string): Promise<PortalLink | null> {
  const opened = await openFamilyLink(deps, token);
  return opened.ok ? opened.value : null;
}

/**
 * A family writes to their child's teacher through their portal link. The teacher gets an email
 * saying a family of the class wrote, with where to read it: never the message, never the child.
 */
export class SendFamilyMessage {
  constructor(
    private readonly deps: FamilyDeps &
      NoticeDeps & {
        readonly familyMessages: FamilyMessageRepository;
        readonly classes: ClassRepository;
        readonly ids: IdGenerator;
        readonly rateLimiter: RateLimiter;
      },
  ) {}

  async execute(input: {
    readonly token: string;
    readonly body: string;
  }): Promise<Result<FamilyMessage, UseCaseError>> {
    const { deps } = this;
    const link = await familyLink(deps, input.token);
    if (link === null) return fail('not_found');
    const at = deps.clock.now();
    const made = createFamilyMessage({
      id: deps.ids.next() as FamilyMessageId,
      schoolId: link.schoolId,
      studentId: link.studentId,
      classId: link.classId,
      from: 'family',
      authorId: null,
      body: input.body,
      sentAt: at,
    });
    if (!made.ok) return made;
    const allowed = await deps.rateLimiter.hit({
      key: `family-message:${link.id}`,
      ...rateRules.familyMessage,
      at,
    });
    if (!allowed) return fail('rate_limited');
    await deps.familyMessages.save(made.value);
    const cls = await deps.classes.findById(link.schoolId, link.classId);
    const teacher = cls === null ? null : await deps.users.findById(link.schoolId, cls.teacherId);
    if (cls !== null && teacher !== null) {
      await notify(deps, link.schoolId, teacher.email, () =>
        deps.mailTemplates.familyMessageNotice({
          language: teacher.language,
          className: cls.name,
          url: `${deps.appUrl}/${teacher.language}/app/messages/${link.studentId}`,
        }),
      );
    }
    return ok(made.value);
  }
}

/** A message as the family sees it: whether it arrived since they last looked. */
export type FamilyViewMessage = FamilyMessage & { readonly isNew: boolean };

/** The family's conversation with the teacher; opening it marks the teacher's replies read. */
export class ReadFamilyMessages {
  constructor(
    private readonly deps: FamilyDeps & { readonly familyMessages: FamilyMessageRepository },
  ) {}

  async execute(input: {
    readonly token: string;
  }): Promise<Result<readonly FamilyViewMessage[], UseCaseError>> {
    const { deps } = this;
    const link = await familyLink(deps, input.token);
    if (link === null) return fail('not_found');
    const messages = await deps.familyMessages.listByStudent(link.schoolId, link.studentId);
    if (unreadCount(messages, 'family') > 0) {
      await deps.familyMessages.markRead(link.schoolId, link.studentId, 'staff', deps.clock.now());
    }
    return ok(messages.map((m) => ({ ...m, isNew: m.from === 'staff' && m.readAt === null })));
  }
}

export interface ConversationRow {
  readonly student: Student;
  readonly className: string;
  readonly last: FamilyMessage;
  /** The family's messages not read by the class's teacher. */
  readonly unread: number;
}

/**
 * The conversations a staff member may read, newest first: their own classes', and every one for
 * whoever runs the school.
 */
export class ListFamilyConversations {
  constructor(private readonly deps: ConversationDeps) {}

  async execute(input: { readonly actor: User }): Promise<readonly ConversationRow[]> {
    const { actor } = input;
    const { deps } = this;
    const poster = await posterOf(deps, actor);
    const classes = new Map(
      (await deps.classes.listBySchool(actor.schoolId, { includeArchived: true })).map((cls) => [
        cls.id as string,
        cls,
      ]),
    );
    const byStudent = new Map<string, FamilyMessage[]>();
    for (const message of await deps.familyMessages.listBySchool(actor.schoolId)) {
      byStudent.set(message.studentId, [...(byStudent.get(message.studentId) ?? []), message]);
    }
    const rows: ConversationRow[] = [];
    for (const [studentId, messages] of byStudent) {
      const student = await deps.students.findById(actor.schoolId, studentId as StudentId);
      const cls = student === null ? undefined : classes.get(student.classId);
      const last = messages.at(-1);
      if (student === null || cls === undefined || last === undefined) continue;
      if (!mayReadConversation(poster, cls.teacherId)) continue;
      rows.push({ student, className: cls.name, last, unread: unreadCount(messages, 'staff') });
    }
    return rows.sort((a, b) => b.last.sentAt.getTime() - a.last.sentAt.getTime());
  }
}

export interface Conversation {
  readonly student: Student;
  readonly className: string;
  readonly messages: readonly FamilyMessage[];
  readonly canReply: boolean;
  /** The names of the staff who replied, by their ID. */
  readonly authorNames: Readonly<Record<string, string>>;
}

/**
 * One conversation, for its class's teacher or whoever runs the school. Only the teacher's
 * reading marks the family's messages read, so oversight never hides a message from them.
 */
export class GetFamilyConversation {
  constructor(
    private readonly deps: ConversationDeps & {
      readonly clock: Clock;
      readonly users: UserRepository;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly studentId: StudentId;
  }): Promise<Result<Conversation, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const found = await studentAndClass(deps, actor, input.studentId);
    if (!found.ok) return found;
    const { student, cls } = found.value;
    const poster = await posterOf(deps, actor);
    if (!mayReadConversation(poster, cls.teacherId)) return fail('forbidden');
    const messages = await deps.familyMessages.listByStudent(actor.schoolId, student.id);
    const canReply = mayReplyToFamily(poster, cls.teacherId);
    if (canReply && unreadCount(messages, 'staff') > 0) {
      await deps.familyMessages.markRead(actor.schoolId, student.id, 'family', deps.clock.now());
    }
    const authorNames: Record<string, string> = {};
    for (const authorId of new Set(
      messages.flatMap((m) => (m.authorId === null ? [] : [m.authorId])),
    )) {
      const author = await deps.users.findById(actor.schoolId, authorId);
      if (author !== null) authorNames[authorId] = author.name;
    }
    return ok({ student, className: cls.name, messages, canReply, authorNames });
  }
}

/** The class's teacher answers the family, who gets an email saying so in their language. */
export class ReplyToFamily {
  constructor(
    private readonly deps: ConversationDeps &
      NoticeDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly studentId: StudentId;
    readonly body: string;
  }): Promise<Result<FamilyMessage, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const found = await studentAndClass(deps, actor, input.studentId);
    if (!found.ok) return found;
    const { student, cls } = found.value;
    if (!mayReplyToFamily(await posterOf(deps, actor), cls.teacherId)) return fail('forbidden');
    const made = createFamilyMessage({
      id: deps.ids.next() as FamilyMessageId,
      schoolId: actor.schoolId,
      studentId: student.id,
      classId: cls.id,
      from: 'staff',
      authorId: actor.id,
      body: input.body,
      sentAt: deps.clock.now(),
    });
    if (!made.ok) return made;
    await deps.familyMessages.save(made.value);
    const school = await deps.schools.findById(actor.schoolId);
    const language: Language = student.familyLanguage ?? actor.language;
    await notify(deps, actor.schoolId, student.parentEmail, () =>
      deps.mailTemplates.familyReplyNotice({
        language,
        schoolName: school?.name ?? '',
        className: cls.name,
      }),
    );
    return ok(made.value);
  }
}

/** The family messages waiting for this teacher (in the classes they teach). */
export class CountUnreadFamilyMessages {
  constructor(private readonly deps: ConversationDeps) {}

  async execute(input: { readonly actor: User }): Promise<number> {
    const { actor } = input;
    const { deps } = this;
    const own = new Set(
      (await deps.classes.listByTeacher(actor.schoolId, actor.id, { includeArchived: true })).map(
        (cls) => cls.id as string,
      ),
    );
    if (own.size === 0) return 0;
    const messages = await deps.familyMessages.listBySchool(actor.schoolId);
    let count = 0;
    for (const message of messages) {
      if (message.from !== 'family' || message.readAt !== null) continue;
      const student = await deps.students.findById(actor.schoolId, message.studentId);
      if (student !== null && own.has(student.classId)) count += 1;
    }
    return count;
  }
}
