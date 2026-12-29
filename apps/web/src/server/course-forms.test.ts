import { describe, expect, it } from 'vitest';
import { aCourseLesson } from '@thp/testing';
import {
  lessonErrorPlace,
  parseCourseRequest,
  parseLessonContent,
  parseOutlineChange,
} from './course-forms.ts';

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

describe('the course forms', () => {
  it('read a new course, leaving out what was not filled in', () => {
    expect(
      parseCourseRequest(form({ title: ' Fractions ', subject: 'math', grade: '3', units: '4' })),
    ).toEqual({
      title: 'Fractions',
      subject: 'math',
      grade: '3',
      language: '',
      standardsList: '',
      standardsCourse: null,
      notes: null,
      units: 4,
    });
  });

  it('read each change to the outline, and nothing else', () => {
    const change = (fields: Record<string, string>) => parseOutlineChange(form(fields));
    expect(change({ change: 'add_unit', title: ' New ' })).toEqual({
      kind: 'add_unit',
      title: 'New',
    });
    expect(change({ change: 'rename_unit', unitId: 'u', title: 'x' })).toEqual({
      kind: 'rename_unit',
      unitId: 'u',
      title: 'x',
    });
    expect(change({ change: 'move_unit', unitId: 'u', to: 'up' })).toMatchObject({ to: 'up' });
    expect(change({ change: 'delete_unit', unitId: 'u' })).toMatchObject({ unitId: 'u' });
    expect(change({ change: 'add_lesson', unitId: 'u', title: 'x' })).toMatchObject({ title: 'x' });
    expect(change({ change: 'move_lesson', lessonId: 'l' })).toEqual({
      kind: 'move_lesson',
      lessonId: 'l',
      to: 'down',
    });
    expect(change({ change: 'delete_lesson', lessonId: 'l' })).toMatchObject({ lessonId: 'l' });
    expect(change({ change: 'drop_table' })).toBeNull();
  });

  it('read a lesson from the editor, and refuse anything that is not one', () => {
    const { title, objective, minutes, standards, parts, items, checks } = aCourseLesson();
    const content = { title, objective, minutes, standards, parts, items, checks };
    expect(parseLessonContent({ ...content, ready: true })).toEqual(content);
    expect(parseLessonContent({ ...content, parts: 'x' })).toBeNull();
    expect(parseLessonContent({ ...content, minutes: 'ten' })).toBeNull();
    expect(parseLessonContent({ ...content, items: [{ kind: 'student', id: 's' }] })).toBeNull();
    expect(parseLessonContent(null)).toBeNull();
  });

  it('say where in the lesson a mistake is', () => {
    expect(lessonErrorPlace('parts.2.alt')).toEqual({ kind: 'part', index: 2 });
    expect(lessonErrorPlace('checks.0')).toEqual({ kind: 'question', index: 0 });
    expect(lessonErrorPlace('title')).toEqual({ kind: 'field', field: 'title' });
  });
});
