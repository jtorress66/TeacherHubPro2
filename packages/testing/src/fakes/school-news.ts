import {
  compareDates,
  newestFirst,
  type Announcement,
  type AnnouncementId,
  type SchoolEvent,
  type SchoolEventId,
  type SchoolId,
} from '@thp/domain';
import type { AnnouncementRepository, SchoolEventRepository } from '@thp/ports';

export class InMemoryAnnouncementRepository implements AnnouncementRepository {
  private readonly posts = new Map<string, Announcement>();

  save(announcement: Announcement): Promise<void> {
    this.posts.set(announcement.id, announcement);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: AnnouncementId): Promise<Announcement | null> {
    const post = this.posts.get(id);
    return Promise.resolve(post?.schoolId === schoolId ? post : null);
  }

  remove(schoolId: SchoolId, id: AnnouncementId): Promise<void> {
    if (this.posts.get(id)?.schoolId === schoolId) this.posts.delete(id);
    return Promise.resolve();
  }

  listBySchool(schoolId: SchoolId, since?: Date): Promise<readonly Announcement[]> {
    return Promise.resolve(
      [...this.posts.values()]
        .filter(
          (post) =>
            post.schoolId === schoolId &&
            (since === undefined || post.postedAt.getTime() >= since.getTime()),
        )
        .sort(newestFirst),
    );
  }
}

export class InMemorySchoolEventRepository implements SchoolEventRepository {
  private readonly events = new Map<string, SchoolEvent>();

  save(event: SchoolEvent): Promise<void> {
    this.events.set(event.id, event);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: SchoolEventId): Promise<SchoolEvent | null> {
    const event = this.events.get(id);
    return Promise.resolve(event?.schoolId === schoolId ? event : null);
  }

  remove(schoolId: SchoolId, id: SchoolEventId): Promise<void> {
    if (this.events.get(id)?.schoolId === schoolId) this.events.delete(id);
    return Promise.resolve();
  }

  listBySchool(schoolId: SchoolId): Promise<readonly SchoolEvent[]> {
    return Promise.resolve(
      [...this.events.values()]
        .filter((event) => event.schoolId === schoolId)
        .sort((a, b) => compareDates(a.startDate, b.startDate) || a.id.localeCompare(b.id)),
    );
  }
}
