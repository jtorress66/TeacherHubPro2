import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import {
  createFamilyMessage,
  maxFamilyMessageLength,
  mayReadConversation,
  mayReplyToFamily,
  unreadCount,
  type FamilyMessage,
  type FamilyMessageId,
} from './family-message.ts';

const at = new Date('2026-11-30T15:00:00Z');
const teacher = { id: 'teacher-1' as UserId, managesSchool: false };
const admin = { id: 'admin-1' as UserId, managesSchool: true };

const message = (overrides: Partial<Parameters<typeof createFamilyMessage>[0]> = {}) =>
  valueOf(
    createFamilyMessage({
      id: 'msg-1' as FamilyMessageId,
      schoolId: 'school-1' as SchoolId,
      studentId: 'student-1' as StudentId,
      classId: 'class-1' as ClassId,
      from: 'family',
      authorId: null,
      body: '  Ana will be late tomorrow.\n\nThank you! ',
      sentAt: at,
      ...overrides,
    }),
  );

describe('createFamilyMessage', () => {
  it('keeps a trimmed message, who it is from, and that it is not read yet', () => {
    expect(message()).toEqual({
      id: 'msg-1',
      schoolId: 'school-1',
      studentId: 'student-1',
      classId: 'class-1',
      from: 'family',
      authorId: null,
      body: 'Ana will be late tomorrow.\n\nThank you!',
      sentAt: at,
      readAt: null,
    });
  });

  it('refuses an empty message or one that is too long', () => {
    const base = {
      id: 'msg-1' as FamilyMessageId,
      schoolId: 'school-1' as SchoolId,
      studentId: 'student-1' as StudentId,
      classId: 'class-1' as ClassId,
      from: 'staff' as const,
      authorId: teacher.id,
      sentAt: at,
    };
    expect(createFamilyMessage({ ...base, body: '  ' })).toEqual({
      ok: false,
      error: { field: 'body', code: 'required' },
    });
    expect(createFamilyMessage({ ...base, body: 'x'.repeat(maxFamilyMessageLength + 1) })).toEqual({
      ok: false,
      error: { field: 'body', code: 'too_long' },
    });
  });
});

describe('who reads and who replies', () => {
  it('lets the class’s teacher read and reply, and whoever runs the school only read', () => {
    expect(mayReadConversation(teacher, teacher.id)).toBe(true);
    expect(mayReplyToFamily(teacher, teacher.id)).toBe(true);
    expect(mayReadConversation(admin, teacher.id)).toBe(true);
    expect(mayReplyToFamily(admin, teacher.id)).toBe(false);
    const other = { id: 'teacher-2' as UserId, managesSchool: false };
    expect(mayReadConversation(other, teacher.id)).toBe(false);
    expect(mayReplyToFamily(other, teacher.id)).toBe(false);
  });

  it('lets someone who runs the school and teaches the class reply too', () => {
    expect(mayReplyToFamily({ id: teacher.id, managesSchool: true }, teacher.id)).toBe(true);
  });
});

describe('unreadCount', () => {
  it('counts the other side’s messages not read yet', () => {
    const messages: FamilyMessage[] = [
      message({ id: 'm1' as FamilyMessageId }),
      { ...message({ id: 'm2' as FamilyMessageId }), readAt: at },
      message({ id: 'm3' as FamilyMessageId, from: 'staff', authorId: teacher.id }),
    ];
    expect(unreadCount(messages, 'staff')).toBe(1);
    expect(unreadCount(messages, 'family')).toBe(1);
  });
});
