import { describe, expect, it } from 'vitest';
import { aCourseLesson } from '@thp/testing';
import { lessonState, subjectAndGrade } from './course-view.ts';

const now = new Date('2027-01-05T12:00:00Z');

describe('a course on its page', () => {
  it('says where each lesson is', () => {
    const state = (overrides: Parameters<typeof aCourseLesson>[0]) =>
      lessonState(aCourseLesson(overrides), now);
    expect(state({})).toBe('ready');
    expect(state({ ready: false })).toBe('check');
    expect(state({ ready: false, parts: [], checks: [] })).toBe('empty');
    expect(state({ writing: 'working', writingSince: now })).toBe('writing');
    expect(state({ writing: 'working', writingSince: new Date('2027-01-05T11:00:00Z') })).toBe(
      'failed',
    );
    expect(state({ writing: 'failed' })).toBe('failed');
  });

  it('names its subject and grade, kindergarten by its own name', () => {
    expect(subjectAndGrade('en', { subject: 'math', grade: '3' })).toBe('Mathematics · Grade 3');
    expect(subjectAndGrade('en', { subject: 'math', grade: 'K' })).toBe(
      'Mathematics · Kindergarten',
    );
  });
});
