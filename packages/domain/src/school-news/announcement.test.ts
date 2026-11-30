import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, UserId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import {
  createAnnouncement,
  familyAnnouncementDays,
  familyAnnouncements,
  maxAnnouncementBodyLength,
  maxAnnouncementTitleLength,
  mayPostAnnouncement,
  mayRemoveAnnouncement,
  type Announcement,
  type AnnouncementId,
  type AnnouncementInput,
} from './announcement.ts';

const postedAt = new Date('2026-11-30T14:00:00Z');
const admin = { id: 'admin-1' as UserId, managesSchool: true };
const teacher = { id: 'teacher-1' as UserId, managesSchool: false };
const classA = 'class-a' as ClassId;
const classB = 'class-b' as ClassId;

const input = (overrides: Partial<AnnouncementInput> = {}): AnnouncementInput => ({
  id: 'ann-1' as AnnouncementId,
  schoolId: 'school-1' as SchoolId,
  classId: null,
  authorId: admin.id,
  title: '  No school on Friday ',
  body: ' Teachers have a training day. \n\nSee you Monday. ',
  emailFamilies: true,
  postedAt,
  ...overrides,
});

const made = (overrides: Partial<AnnouncementInput> = {}): Announcement =>
  valueOf(createAnnouncement(input(overrides)));

describe('createAnnouncement', () => {
  it('keeps a trimmed title and message, the audience and whether families are emailed', () => {
    expect(made()).toEqual({
      id: 'ann-1',
      schoolId: 'school-1',
      classId: null,
      authorId: 'admin-1',
      title: 'No school on Friday',
      body: 'Teachers have a training day. \n\nSee you Monday.',
      emailFamilies: true,
      postedAt,
    });
  });

  it('needs a title and a message', () => {
    expect(createAnnouncement(input({ title: '  ' }))).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
    expect(createAnnouncement(input({ body: '' }))).toEqual({
      ok: false,
      error: { field: 'body', code: 'required' },
    });
  });

  it('refuses a title or message that is too long', () => {
    expect(
      createAnnouncement(input({ title: 'x'.repeat(maxAnnouncementTitleLength + 1) })),
    ).toEqual({ ok: false, error: { field: 'title', code: 'too_long' } });
    expect(createAnnouncement(input({ body: 'x'.repeat(maxAnnouncementBodyLength + 1) }))).toEqual({
      ok: false,
      error: { field: 'body', code: 'too_long' },
    });
  });
});

describe('mayPostAnnouncement', () => {
  it('lets whoever runs the school post to the whole school or to any class', () => {
    expect(mayPostAnnouncement(admin, { kind: 'school' })).toBe(true);
    expect(mayPostAnnouncement(admin, { kind: 'class', teacherId: teacher.id })).toBe(true);
  });

  it('lets a teacher post only to a class they teach', () => {
    expect(mayPostAnnouncement(teacher, { kind: 'class', teacherId: teacher.id })).toBe(true);
    expect(mayPostAnnouncement(teacher, { kind: 'class', teacherId: 'teacher-2' as UserId })).toBe(
      false,
    );
    expect(mayPostAnnouncement(teacher, { kind: 'school' })).toBe(false);
  });
});

describe('mayRemoveAnnouncement', () => {
  it('lets the author or whoever runs the school delete a post, and no one else', () => {
    const post = made({ authorId: teacher.id, classId: classA });
    expect(mayRemoveAnnouncement(teacher, post)).toBe(true);
    expect(mayRemoveAnnouncement(admin, post)).toBe(true);
    expect(mayRemoveAnnouncement({ id: 'teacher-2' as UserId, managesSchool: false }, post)).toBe(
      false,
    );
  });
});

describe('familyAnnouncements', () => {
  const daysAgo = (days: number) => new Date(postedAt.getTime() - days * 86_400_000);

  it('shows a family the whole-school posts and their class’s posts, newest first', () => {
    const school = made({ id: 'a1' as AnnouncementId, postedAt: daysAgo(3) });
    const ownClass = made({ id: 'a2' as AnnouncementId, classId: classA, postedAt: daysAgo(1) });
    const otherClass = made({ id: 'a3' as AnnouncementId, classId: classB, postedAt: daysAgo(0) });

    expect(familyAnnouncements([school, otherClass, ownClass], classA, postedAt)).toEqual([
      ownClass,
      school,
    ]);
  });

  it(`leaves out posts older than ${String(familyAnnouncementDays)} days`, () => {
    const recent = made({ id: 'a1' as AnnouncementId, postedAt: daysAgo(familyAnnouncementDays) });
    const old = made({ id: 'a2' as AnnouncementId, postedAt: daysAgo(familyAnnouncementDays + 1) });

    expect(familyAnnouncements([recent, old], classA, postedAt)).toEqual([recent]);
  });
});
