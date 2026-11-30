import type { ClassId, Id, SchoolId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { requiredText, type ValidationError } from '../shared/validation.ts';

export type AnnouncementId = Id<'Announcement'>;

export const maxAnnouncementTitleLength = 150;
export const maxAnnouncementBodyLength = 5000;
/** Families see posts from this many days back. */
export const familyAnnouncementDays = 30;

/** News for families: the whole school's (no class) or one class's. Shown as written. */
export interface Announcement {
  readonly id: AnnouncementId;
  readonly schoolId: SchoolId;
  /** Null for the whole school. */
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly title: string;
  readonly body: string;
  readonly emailFamilies: boolean;
  readonly postedAt: Date;
}

export interface AnnouncementInput {
  readonly id: AnnouncementId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly title: string;
  readonly body: string;
  readonly emailFamilies?: boolean;
  readonly postedAt: Date;
}

export function createAnnouncement(
  input: AnnouncementInput,
): Result<Announcement, ValidationError> {
  const title = requiredText('title', input.title, maxAnnouncementTitleLength);
  if (!title.ok) return title;
  const body = requiredText('body', input.body, maxAnnouncementBodyLength);
  if (!body.ok) return body;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    classId: input.classId,
    authorId: input.authorId,
    title: title.value,
    body: body.value,
    emailFamilies: input.emailFamilies === true,
    postedAt: input.postedAt,
  });
}

/** Someone posting: whether they run the school decides what they may post and delete. */
export interface Poster {
  readonly id: UserId;
  readonly managesSchool: boolean;
}

/** Who a post is for: the whole school, or a class and the teacher who teaches it. */
export type AnnouncementAudience =
  { readonly kind: 'school' } | { readonly kind: 'class'; readonly teacherId: UserId };

/** Whoever runs the school posts anywhere; a teacher posts only to a class they teach. */
export const mayPostAnnouncement = (poster: Poster, audience: AnnouncementAudience): boolean =>
  poster.managesSchool || (audience.kind === 'class' && audience.teacherId === poster.id);

/** The author or whoever runs the school may delete a post. */
export const mayRemoveAnnouncement = (poster: Poster, announcement: Announcement): boolean =>
  poster.managesSchool || announcement.authorId === poster.id;

/** What a family sees: recent whole-school posts and their class's, newest first. */
export function familyAnnouncements(
  announcements: readonly Announcement[],
  classId: ClassId,
  now: Date,
): Announcement[] {
  const since = now.getTime() - familyAnnouncementDays * 86_400_000;
  return announcements
    .filter((a) => (a.classId === null || a.classId === classId) && a.postedAt.getTime() >= since)
    .sort(newestFirst);
}

/** Newest first; the ID settles a tie so the order never changes between page loads. */
export const newestFirst = (a: Announcement, b: Announcement): number =>
  b.postedAt.getTime() - a.postedAt.getTime() || a.id.localeCompare(b.id);
