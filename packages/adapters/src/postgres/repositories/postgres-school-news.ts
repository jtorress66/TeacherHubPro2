import type { Kysely } from 'kysely';
import {
  schoolEventKinds,
  type Announcement,
  type AnnouncementId,
  type ClassId,
  type SchoolEvent,
  type SchoolEventId,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import type { AnnouncementRepository, SchoolEventRepository } from '@thp/ports';
import { localDate, oneOf } from '../mappers/columns.ts';
import type { AnnouncementsTable, Database, SchoolEventsTable } from '../schema.ts';
import { upsert } from '../upsert.ts';

const toAnnouncement = (row: AnnouncementsTable): Announcement => ({
  id: row.id as AnnouncementId,
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId | null,
  authorId: row.author_id as UserId,
  title: row.title,
  body: row.body,
  emailFamilies: row.email_families,
  postedAt: row.posted_at,
});

const announcementRow = (post: Announcement): AnnouncementsTable => ({
  id: post.id,
  school_id: post.schoolId,
  class_id: post.classId,
  author_id: post.authorId,
  title: post.title,
  body: post.body,
  email_families: post.emailFamilies,
  posted_at: post.postedAt,
});

export class PostgresAnnouncementRepository implements AnnouncementRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(announcement: Announcement): Promise<void> {
    return upsert(this.db, 'announcements', announcementRow(announcement));
  }

  async find(schoolId: SchoolId, id: AnnouncementId): Promise<Announcement | null> {
    const row = await this.db
      .selectFrom('announcements')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toAnnouncement(row);
  }

  async remove(schoolId: SchoolId, id: AnnouncementId): Promise<void> {
    await this.db
      .deleteFrom('announcements')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId, since?: Date): Promise<readonly Announcement[]> {
    let query = this.db.selectFrom('announcements').selectAll().where('school_id', '=', schoolId);
    if (since !== undefined) query = query.where('posted_at', '>=', since);
    const rows = await query.orderBy('posted_at', 'desc').orderBy('id').execute();
    return rows.map(toAnnouncement);
  }
}

const toEvent = (row: SchoolEventsTable): SchoolEvent => ({
  id: row.id as SchoolEventId,
  schoolId: row.school_id as SchoolId,
  kind: oneOf(schoolEventKinds, row.kind, 'school_events.kind'),
  title: row.title,
  startDate: localDate(row.start_date, 'school_events.start_date'),
  endDate: localDate(row.end_date, 'school_events.end_date'),
  notes: row.notes,
  createdBy: row.created_by as UserId,
});

const eventRow = (event: SchoolEvent): SchoolEventsTable => ({
  id: event.id,
  school_id: event.schoolId,
  kind: event.kind,
  title: event.title,
  start_date: event.startDate,
  end_date: event.endDate,
  notes: event.notes,
  created_by: event.createdBy,
});

export class PostgresSchoolEventRepository implements SchoolEventRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(event: SchoolEvent): Promise<void> {
    return upsert(this.db, 'school_events', eventRow(event));
  }

  async find(schoolId: SchoolId, id: SchoolEventId): Promise<SchoolEvent | null> {
    const row = await this.db
      .selectFrom('school_events')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toEvent(row);
  }

  async remove(schoolId: SchoolId, id: SchoolEventId): Promise<void> {
    await this.db
      .deleteFrom('school_events')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly SchoolEvent[]> {
    const rows = await this.db
      .selectFrom('school_events')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('start_date')
      .orderBy('id')
      .execute();
    return rows.map(toEvent);
  }
}
