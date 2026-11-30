import { describe, expect, it } from 'vitest';
import {
  createAnnouncement,
  createSchoolEvent,
  type Announcement,
  type AnnouncementId,
  type AnnouncementInput,
  type ClassId,
  type SchoolEvent,
  type SchoolEventId,
  type SchoolEventInput,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import type { AnnouncementRepository, SchoolEventRepository } from '@thp/ports';

/** Uses the shared fixtures: teacher-1, class-1 and class-2 at school-a; school-b is another. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const postedAt = new Date('2026-11-30T14:00:00.000Z');

function announcement(id: string, overrides: Partial<AnnouncementInput> = {}): Announcement {
  const made = createAnnouncement({
    id: id as AnnouncementId,
    schoolId: schoolA,
    classId: null,
    authorId: 'teacher-1' as UserId,
    title: 'Picture day',
    body: 'Wear your best smile.',
    emailFamilies: false,
    postedAt,
    ...overrides,
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

function schoolEvent(id: string, overrides: Partial<SchoolEventInput> = {}): SchoolEvent {
  const made = createSchoolEvent({
    id: id as SchoolEventId,
    schoolId: schoolA,
    kind: 'no_school',
    title: 'Thanksgiving',
    startDate: '2026-11-26',
    endDate: '2026-11-27',
    notes: 'Offices closed',
    createdBy: 'teacher-1' as UserId,
    ...overrides,
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function announcementRepositoryContract(
  name: string,
  make: () => AnnouncementRepository,
): void {
  describe(`${name} (AnnouncementRepository contract)`, () => {
    it('keeps a post and finds it in its own school only', async () => {
      const repo = make();
      const post = announcement('ann-1', { classId: 'class-1' as ClassId, emailFamilies: true });
      await repo.save(post);

      expect(await repo.find(schoolA, post.id)).toEqual(post);
      expect(await repo.find(schoolB, post.id)).toBeNull();
      expect(await repo.listBySchool(schoolB)).toEqual([]);
    });

    it('lists the school’s posts newest first, from a date when asked', async () => {
      const repo = make();
      const day = 86_400_000;
      const old = announcement('ann-old', { postedAt: new Date(postedAt.getTime() - 40 * day) });
      const recent = announcement('ann-recent', { classId: 'class-2' as ClassId });
      const middle = announcement('ann-middle', {
        postedAt: new Date(postedAt.getTime() - 2 * day),
      });
      for (const post of [middle, old, recent]) await repo.save(post);

      expect(await repo.listBySchool(schoolA)).toEqual([recent, middle, old]);
      expect(await repo.listBySchool(schoolA, new Date(postedAt.getTime() - 30 * day))).toEqual([
        recent,
        middle,
      ]);
    });

    it('replaces a post saved again, and removes one only in its own school', async () => {
      const repo = make();
      await repo.save(announcement('ann-1'));
      await repo.save(announcement('ann-1', { title: 'Picture day moved' }));
      expect((await repo.find(schoolA, 'ann-1' as AnnouncementId))?.title).toBe(
        'Picture day moved',
      );

      await repo.remove(schoolB, 'ann-1' as AnnouncementId);
      expect(await repo.find(schoolA, 'ann-1' as AnnouncementId)).not.toBeNull();
      await repo.remove(schoolA, 'ann-1' as AnnouncementId);
      expect(await repo.find(schoolA, 'ann-1' as AnnouncementId)).toBeNull();
    });
  });
}

export function schoolEventRepositoryContract(
  name: string,
  make: () => SchoolEventRepository,
): void {
  describe(`${name} (SchoolEventRepository contract)`, () => {
    it('keeps an event and finds it in its own school only', async () => {
      const repo = make();
      const event = schoolEvent('event-1');
      await repo.save(event);

      expect(await repo.find(schoolA, event.id)).toEqual(event);
      expect(await repo.find(schoolB, event.id)).toBeNull();
      expect(await repo.listBySchool(schoolB)).toEqual([]);
    });

    it('lists the school’s events earliest first', async () => {
      const repo = make();
      const fair = schoolEvent('event-fair', {
        kind: 'event',
        title: 'Science fair',
        startDate: '2026-12-10',
        endDate: null,
        notes: null,
      });
      const thanksgiving = schoolEvent('event-1');
      await repo.save(fair);
      await repo.save(thanksgiving);

      expect(await repo.listBySchool(schoolA)).toEqual([thanksgiving, fair]);
    });

    it('replaces an event saved again, and removes one only in its own school', async () => {
      const repo = make();
      await repo.save(schoolEvent('event-1'));
      await repo.save(schoolEvent('event-1', { endDate: '2026-11-28' }));
      expect((await repo.find(schoolA, 'event-1' as SchoolEventId))?.endDate).toBe('2026-11-28');

      await repo.remove(schoolB, 'event-1' as SchoolEventId);
      expect(await repo.find(schoolA, 'event-1' as SchoolEventId)).not.toBeNull();
      await repo.remove(schoolA, 'event-1' as SchoolEventId);
      expect(await repo.find(schoolA, 'event-1' as SchoolEventId)).toBeNull();
    });
  });
}
