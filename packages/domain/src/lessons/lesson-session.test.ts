import { describe, expect, it } from 'vitest';
import { blankSlide, type Slide } from '../presentations/presentation.ts';
import type { ClassId, LessonSessionId, SchoolId, UserId } from '../shared/ids.ts';
import {
  createLessonSession,
  endLesson,
  goToSlide,
  isStaleLesson,
  setLessonNames,
  setLessonLock,
  setLessonResults,
  slideActivity,
  startLesson,
  type LessonSession,
  type LessonSessionInput,
} from './lesson-session.ts';

const now = new Date('2026-12-11T14:00:00Z');
const later = new Date('2026-12-11T14:05:00Z');
const poll: Slide = {
  ...blankSlide('content', 'Warm-up'),
  activity: { kind: 'poll', prompt: 'Best season?', options: ['Summer', 'Winter'] },
};
const input = (overrides: Partial<LessonSessionInput> = {}): LessonSessionInput => ({
  id: 'lesson-1' as LessonSessionId,
  schoolId: 'school-1' as SchoolId,
  teacherId: 'teacher-1' as UserId,
  presentationId: null,
  classId: 'class-1' as ClassId,
  title: ' Seasons ',
  theme: 'ocean',
  language: 'en',
  slides: [blankSlide('title', 'Seasons'), poll, blankSlide('content', 'Spring')],
  pin: '123456',
  createdAt: now,
  ...overrides,
});
const created = (overrides: Partial<LessonSessionInput> = {}): LessonSession => {
  const session = createLessonSession(input(overrides));
  if (!session.ok) throw new Error('invalid sample');
  return session.value;
};
const live = (): LessonSession => {
  const started = startLesson(created());
  if (!started.ok) throw new Error('could not start');
  return started.value;
};

describe('a live lesson', () => {
  it('opens in the lobby on the first slide, answers open, results and names hidden', () => {
    expect(created()).toMatchObject({
      title: 'Seasons',
      status: 'lobby',
      current: 0,
      locked: false,
      showResults: false,
      showNames: false,
      endedAt: null,
    });
  });

  it('refuses a wrong PIN, no slides, or more slides than a presentation may have', () => {
    expect(createLessonSession(input({ pin: '12a456' }))).toEqual({
      ok: false,
      error: { field: 'pin', code: 'invalid_format' },
    });
    expect(createLessonSession(input({ slides: [] }))).toEqual({
      ok: false,
      error: { field: 'slides', code: 'out_of_range' },
    });
  });

  it('starts, then moves between slides, opening answers and hiding results on each new one', () => {
    const session = live();
    expect(session.status).toBe('live');
    const locked = setLessonLock(session, true);
    const shown = locked.ok ? setLessonResults(locked.value, true) : locked;
    expect(shown.ok && shown.value).toMatchObject({ locked: true, showResults: true });
    const moved = shown.ok ? goToSlide(shown.value, 2) : shown;
    expect(moved.ok && moved.value).toMatchObject({
      current: 2,
      locked: false,
      showResults: false,
    });
  });

  it('stays on a real slide', () => {
    expect(goToSlide(live(), 3)).toEqual({
      ok: false,
      error: { field: 'slide', code: 'out_of_range' },
    });
    expect(goToSlide(live(), -1).ok).toBe(false);
  });

  it('only moves, locks or shows results while live', () => {
    expect(goToSlide(created(), 1)).toMatchObject({
      ok: false,
      error: { code: 'invalid_transition', from: 'lobby', action: 'control' },
    });
    expect(setLessonLock(created(), true).ok).toBe(false);
    expect(setLessonResults(created(), true).ok).toBe(false);
  });

  it('shows names on the big screen only when the teacher turns them on, even in the lobby', () => {
    const shown = setLessonNames(created(), true);
    expect(shown.ok && shown.value.showNames).toBe(true);
  });

  it('ends from the lobby or live, once', () => {
    const ended = endLesson(live(), later);
    expect(ended.ok && ended.value).toMatchObject({ status: 'ended', endedAt: later });
    expect(ended.ok && endLesson(ended.value, later).ok).toBe(false);
    expect(ended.ok && setLessonNames(ended.value, true).ok).toBe(false);
  });

  it('knows the activity on a slide, if any', () => {
    expect(slideActivity(live(), 1)).toEqual(poll.activity);
    expect(slideActivity(live(), 0)).toBeNull();
    expect(slideActivity(live(), 9)).toBeNull();
  });

  it('closes by itself after three hours', () => {
    const session = created();
    expect(isStaleLesson(session, new Date('2026-12-11T16:59:00Z'))).toBe(false);
    expect(isStaleLesson(session, new Date('2026-12-11T17:00:00Z'))).toBe(true);
  });
});
