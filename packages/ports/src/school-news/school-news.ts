import type {
  Announcement,
  AnnouncementId,
  SchoolEvent,
  SchoolEventId,
  SchoolId,
} from '@thp/domain';

/** A school's announcements, to the whole school or to one class. */
export interface AnnouncementRepository {
  /** Adds the post or replaces the one with the same ID. */
  save(announcement: Announcement): Promise<void>;
  find(schoolId: SchoolId, id: AnnouncementId): Promise<Announcement | null>;
  remove(schoolId: SchoolId, id: AnnouncementId): Promise<void>;
  /** The school's posts, newest first; only those posted at or after `since`, when given. */
  listBySchool(schoolId: SchoolId, since?: Date): Promise<readonly Announcement[]>;
}

/** The days on a school's calendar: days with no school, and events. */
export interface SchoolEventRepository {
  /** Adds the event or replaces the one with the same ID. */
  save(event: SchoolEvent): Promise<void>;
  find(schoolId: SchoolId, id: SchoolEventId): Promise<SchoolEvent | null>;
  remove(schoolId: SchoolId, id: SchoolEventId): Promise<void>;
  /** The school's events, earliest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly SchoolEvent[]>;
}
