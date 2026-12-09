import {
  addDays,
  createAnnouncement,
  createSchoolEvent,
  mayPostAnnouncement,
  mayRemoveAnnouncement,
  ok,
  parseEmail,
  schoolCalendarEvent,
  schoolEventsBetween,
  toICalendar,
  upcomingEventDays,
  type Announcement,
  type AnnouncementId,
  type CalendarEvent,
  type Class,
  type ClassId,
  type Job,
  type JobFailure,
  type Language,
  type LocalDate,
  type Poster,
  type Result,
  type SchoolEvent,
  type SchoolEventId,
  type SchoolEventLabels,
  type User,
} from '@thp/domain';
import type {
  AnnouncementRepository,
  ClassRepository,
  Clock,
  IdGenerator,
  JobQueue,
  Mailer,
  MailTemplates,
  PortalLinkRepository,
  SampleSchoolReader,
  SchoolEventRepository,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
  TokenHasher,
  UserRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

export const announcementEmailJobKind = 'announcement_email';

interface AnnouncementEmailPayload {
  readonly announcementId: AnnouncementId;
}

interface PolicyDeps {
  readonly subscriptions: SubscriptionRepository;
}

/** The actor as a poster: whether they run their school decides what they may post. */
const posterOf = async (deps: PolicyDeps, actor: User): Promise<Poster> => ({
  id: actor.id,
  managesSchool: await new SchoolManagementPolicy(deps).allows(actor, actor.schoolId),
});

/**
 * Posts news to the whole school or to one class. When the families are to be emailed, the
 * emails go out from the worker, so a large school never slows the page.
 */
export class PostAnnouncement {
  constructor(
    private readonly deps: PolicyDeps & {
      readonly announcements: AnnouncementRepository;
      readonly classes: ClassRepository;
      readonly ids: IdGenerator;
      readonly clock: Clock;
      readonly jobs: JobQueue;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    /** Null for the whole school. */
    readonly classId: ClassId | null;
    readonly title: string;
    readonly body: string;
    readonly emailFamilies: boolean;
  }): Promise<Result<Announcement, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const cls =
      input.classId === null ? null : await deps.classes.findById(actor.schoolId, input.classId);
    if (input.classId !== null && cls === null) return fail('not_found');
    const audience =
      cls === null
        ? { kind: 'school' as const }
        : { kind: 'class' as const, teacherId: cls.teacherId };
    if (!mayPostAnnouncement(await posterOf(deps, actor), audience)) return fail('forbidden');
    const made = createAnnouncement({
      id: deps.ids.next() as AnnouncementId,
      schoolId: actor.schoolId,
      classId: cls?.id ?? null,
      authorId: actor.id,
      title: input.title,
      body: input.body,
      emailFamilies: input.emailFamilies,
      postedAt: deps.clock.now(),
    });
    if (!made.ok) return made;
    await deps.announcements.save(made.value);
    if (made.value.emailFamilies) {
      const payload: AnnouncementEmailPayload = { announcementId: made.value.id };
      await deps.jobs.enqueue({
        schoolId: actor.schoolId,
        ownerId: actor.id,
        kind: announcementEmailJobKind,
        payload,
      });
    }
    return ok(made.value);
  }
}

/** Deletes a post: its author's or, for whoever runs the school, any of the school's. */
export class DeleteAnnouncement {
  constructor(
    private readonly deps: PolicyDeps & { readonly announcements: AnnouncementRepository },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly announcementId: AnnouncementId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const found = await this.deps.announcements.find(actor.schoolId, input.announcementId);
    if (found === null) return fail('not_found');
    if (!mayRemoveAnnouncement(await posterOf(this.deps, actor), found)) return fail('forbidden');
    await this.deps.announcements.remove(actor.schoolId, found.id);
    return ok(true);
  }
}

/** A post as the staff list shows it. */
export interface AnnouncementRow {
  readonly announcement: Announcement;
  /** Null for the whole school. */
  readonly className: string | null;
  readonly authorName: string;
  readonly canRemove: boolean;
}

export interface AnnouncementList {
  readonly canPostToSchool: boolean;
  /** The classes this person may post to. */
  readonly classes: readonly Class[];
  /** Newest first. */
  readonly announcements: readonly AnnouncementRow[];
}

/**
 * The posts a staff member sees: all of them for whoever runs the school; for a teacher, the
 * whole school's, their own classes' and their own.
 */
export class ListAnnouncements {
  constructor(
    private readonly deps: PolicyDeps & {
      readonly announcements: AnnouncementRepository;
      readonly classes: ClassRepository;
      readonly users: UserRepository;
    },
  ) {}

  async execute(input: { readonly actor: User }): Promise<AnnouncementList> {
    const { actor } = input;
    const { deps } = this;
    const poster = await posterOf(deps, actor);
    const allClasses = await deps.classes.listBySchool(actor.schoolId, { includeArchived: true });
    const classNames = new Map(allClasses.map((cls) => [cls.id, cls.name]));
    const ownClassIds = new Set(
      allClasses.filter((cls) => cls.teacherId === actor.id).map((cls) => cls.id),
    );
    const names = new Map(
      (await deps.users.listBySchool(actor.schoolId)).map((user) => [user.id, user.name]),
    );
    const visible = (post: Announcement): boolean =>
      poster.managesSchool ||
      post.classId === null ||
      ownClassIds.has(post.classId) ||
      post.authorId === actor.id;
    const posts = (await deps.announcements.listBySchool(actor.schoolId)).filter(visible);
    const activeClasses = await deps.classes.listBySchool(actor.schoolId);
    return {
      canPostToSchool: poster.managesSchool,
      classes: activeClasses.filter((cls) =>
        mayPostAnnouncement(poster, { kind: 'class', teacherId: cls.teacherId }),
      ),
      announcements: posts.map((announcement) => ({
        announcement,
        className:
          announcement.classId === null ? null : (classNames.get(announcement.classId) ?? null),
        authorName: names.get(announcement.authorId) ?? '',
        canRemove: mayRemoveAnnouncement(poster, announcement),
      })),
    };
  }
}

/**
 * Emails a post to its families: the class's, or every class's for a whole-school post. One
 * email per address, in the family's language (else the author's). A sample school, or a post
 * deleted before the job ran, sends nothing.
 */
export class AnnouncementEmailHandler implements JobHandler {
  readonly kind = announcementEmailJobKind;

  constructor(
    private readonly deps: {
      readonly announcements: AnnouncementRepository;
      readonly classes: ClassRepository;
      readonly students: StudentRepository;
      readonly users: UserRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolReader;
      readonly mailer: Mailer;
      readonly mailTemplates: MailTemplates;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<
    Result<{ readonly sent: number; readonly failed: number }, { readonly code: JobFailure }>
  > {
    const { deps } = this;
    const nothing = ok({ sent: 0, failed: 0 });
    const { announcementId } = job.payload as AnnouncementEmailPayload;
    const post = await deps.announcements.find(job.schoolId, announcementId);
    if (post === null) return nothing;
    if ((await deps.sampleSchools.find(post.schoolId)) !== null) return nothing;
    const author = await deps.users.findById(post.schoolId, post.authorId);
    const fallback: Language = author?.language ?? 'en';
    const classes =
      post.classId === null
        ? await deps.classes.listBySchool(post.schoolId)
        : [await deps.classes.findById(post.schoolId, post.classId)].filter(
            (cls): cls is Class => cls !== null,
          );
    const families = new Map<string, Language>();
    for (const cls of classes) {
      for (const student of await deps.students.listByClass(post.schoolId, cls.id)) {
        if (student.parentEmail !== null && !families.has(student.parentEmail)) {
          families.set(student.parentEmail, student.familyLanguage ?? fallback);
        }
      }
    }
    const school = await deps.schools.findById(post.schoolId);
    const className = post.classId === null ? null : (classes[0]?.name ?? null);
    let sent = 0;
    let failed = 0;
    for (const [address, language] of families) {
      const to = parseEmail('to', address);
      const content = deps.mailTemplates.announcement({
        language,
        title: post.title,
        body: post.body,
        schoolName: school?.name ?? '',
        className,
      });
      const result = to.ok ? await deps.mailer.send({ to: to.value, ...content }) : to;
      if (result.ok) sent += 1;
      else failed += 1;
    }
    return ok({ sent, failed });
  }
}

/** What an event is made from, as typed in the form. */
export interface SchoolEventDetails {
  readonly kind: string;
  readonly title: string;
  readonly startDate: string;
  readonly endDate?: string | null;
  readonly notes?: string | null;
}

/** Adds a day or days to the school calendar; only whoever runs the school may. */
export class AddSchoolEvent {
  constructor(
    private readonly deps: PolicyDeps & {
      readonly schoolEvents: SchoolEventRepository;
      readonly ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly details: SchoolEventDetails;
  }): Promise<Result<SchoolEvent, UseCaseError>> {
    const { actor } = input;
    if (!(await new SchoolManagementPolicy(this.deps).allows(actor, actor.schoolId))) {
      return fail('forbidden');
    }
    const made = createSchoolEvent({
      ...input.details,
      id: this.deps.ids.next() as SchoolEventId,
      schoolId: actor.schoolId,
      createdBy: actor.id,
    });
    if (!made.ok) return made;
    await this.deps.schoolEvents.save(made.value);
    return ok(made.value);
  }
}

export class DeleteSchoolEvent {
  constructor(
    private readonly deps: PolicyDeps & { readonly schoolEvents: SchoolEventRepository },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly eventId: SchoolEventId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const found = await this.deps.schoolEvents.find(actor.schoolId, input.eventId);
    if (found === null) return fail('not_found');
    if (!(await new SchoolManagementPolicy(this.deps).allows(actor, actor.schoolId))) {
      return fail('forbidden');
    }
    await this.deps.schoolEvents.remove(actor.schoolId, found.id);
    return ok(true);
  }
}

/** The calendar a farther date is not worth showing past. */
const farFuture = '9999-12-31' as LocalDate;

/** The school's events still to come (ending today or later), for everyone in the school. */
export class ListSchoolEvents {
  constructor(
    private readonly deps: PolicyDeps & { readonly schoolEvents: SchoolEventRepository },
  ) {}

  async execute(input: {
    readonly actor: User;
    /** Today in the person's time zone. */
    readonly today: LocalDate;
  }): Promise<{ readonly canManage: boolean; readonly events: readonly SchoolEvent[] }> {
    const { actor } = input;
    const events = await this.deps.schoolEvents.listBySchool(actor.schoolId);
    return {
      canManage: await new SchoolManagementPolicy(this.deps).allows(actor, actor.schoolId),
      events: schoolEventsBetween(events, input.today, farFuture),
    };
  }
}

/** The school events in the window a family or the dashboard looks at. */
export const upcomingSchoolEvents = (
  events: readonly SchoolEvent[],
  today: LocalDate,
): SchoolEvent[] => schoolEventsBetween(events, today, addDays(today, upcomingEventDays));

/** The words a family's calendar uses, in the language their link was opened in. */
export interface FamilyCalendarLabels extends SchoolEventLabels {
  readonly calendarName: (schoolName: string) => string;
}

/**
 * The school calendar behind a family's portal link, for their phone's calendar. School-wide
 * events only, never student information; an unknown, revoked or expired link has none.
 */
export class ReadFamilyCalendar {
  constructor(
    private readonly deps: FamilyLinkDeps & {
      readonly portalLinks: PortalLinkRepository;
      readonly tokenHasher: TokenHasher;
      readonly clock: Clock;
      readonly schools: SchoolRepository;
      readonly schoolEvents: SchoolEventRepository;
    },
  ) {}

  async execute(input: {
    readonly token: string;
    readonly labels: FamilyCalendarLabels;
  }): Promise<
    Result<{ readonly text: string; readonly events: readonly CalendarEvent[] }, UseCaseError>
  > {
    const { deps } = this;
    const now = deps.clock.now();
    const opened = await openFamilyLink(deps, input.token);
    if (!opened.ok) return opened;
    const link = opened.value;
    const school = await deps.schools.findById(link.schoolId);
    const events = (await deps.schoolEvents.listBySchool(link.schoolId)).map((event) =>
      schoolCalendarEvent(event, input.labels),
    );
    return ok({
      events,
      text: toICalendar(input.labels.calendarName(school?.name ?? ''), events, now),
    });
  }
}
