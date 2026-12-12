import { describe, expect, it } from 'vitest';
import type { SlideActivity } from '../presentations/slide-activity.ts';
import type { LessonParticipantId, LessonSessionId, SchoolId, StudentId } from '../shared/ids.ts';
import {
  checkAnswer,
  joinLesson,
  maxDrawingPoints,
  removeParticipant,
  slideResults,
  type LessonResponse,
  type ResponseAnswer,
} from './lesson-response.ts';

const poll: SlideActivity = { kind: 'poll', prompt: 'Best?', options: ['A', 'B', 'C'] };
const check: SlideActivity = {
  kind: 'quick_check',
  prompt: '2+2?',
  options: ['3', '4'],
  answer: 1,
};
const cloud: SlideActivity = { kind: 'word_cloud', prompt: 'One word' };
const open: SlideActivity = { kind: 'open_answer', prompt: 'Why?' };
const draw: SlideActivity = { kind: 'draw', prompt: 'Draw it' };
const self: SlideActivity = { kind: 'self_check', prompt: 'How sure are you?' };

const failed = (activity: SlideActivity, input: Parameters<typeof checkAnswer>[1]) => {
  const result = checkAnswer(activity, input);
  return result.ok ? null : result.error;
};

describe('a student’s answer', () => {
  it('picks one of the choices in a poll or quick check', () => {
    expect(checkAnswer(poll, { choice: 2 })).toEqual({
      ok: true,
      value: { kind: 'choice', choice: 2 },
    });
    expect(failed(check, { choice: 2 })).toEqual({ field: 'choice', code: 'out_of_range' });
    expect(failed(poll, { text: 'A' })).toEqual({ field: 'choice', code: 'out_of_range' });
  });

  it('is a word or two for a word cloud, and a few sentences for an open answer', () => {
    expect(checkAnswer(cloud, { text: '  Lava ' })).toEqual({
      ok: true,
      value: { kind: 'text', text: 'Lava' },
    });
    expect(failed(cloud, { text: 'x'.repeat(41) })).toEqual({ field: 'text', code: 'too_long' });
    expect(failed(cloud, { text: ' ' })).toEqual({ field: 'text', code: 'required' });
    expect(checkAnswer(open, { text: 'x'.repeat(500) }).ok).toBe(true);
    expect(failed(open, { text: 'x'.repeat(501) })?.code).toBe('too_long');
  });

  it('is a drawing of strokes on a 1000 by 1000 board, with a cap on points', () => {
    const stroke = [10, 20, 30, 40];
    expect(checkAnswer(draw, { strokes: [stroke] })).toEqual({
      ok: true,
      value: { kind: 'drawing', strokes: [stroke] },
    });
    expect(failed(draw, { strokes: [] })).toEqual({ field: 'strokes', code: 'required' });
    expect(failed(draw, { strokes: [[10, 20, 30]] })?.code).toBe('invalid_format');
    expect(failed(draw, { strokes: [[10, 1001]] })?.code).toBe('invalid_format');
    expect(failed(draw, { strokes: [[10.5, 20]] })?.code).toBe('invalid_format');
    const tooMany = [Array.from({ length: (maxDrawingPoints + 1) * 2 }, () => 5)];
    expect(failed(draw, { strokes: tooMany })?.code).toBe('too_long');
  });

  it('is a rating from 1 to 4 for a self-check', () => {
    expect(checkAnswer(self, { rating: 4 })).toEqual({
      ok: true,
      value: { kind: 'rating', rating: 4 },
    });
    expect(failed(self, { rating: 5 })).toEqual({ field: 'rating', code: 'out_of_range' });
  });
});

const response = (participant: string, answer: ResponseAnswer, hidden = false): LessonResponse => ({
  schoolId: 'school-1' as SchoolId,
  sessionId: 'lesson-1' as LessonSessionId,
  participantId: participant as LessonParticipantId,
  slide: 1,
  answer,
  hidden,
  answeredAt: new Date('2026-12-11T14:00:00Z'),
});

describe('a slide’s results', () => {
  it('counts each choice, and knows a quick check’s right answer', () => {
    const responses = [
      response('p1', { kind: 'choice', choice: 1 }),
      response('p2', { kind: 'choice', choice: 1 }),
      response('p3', { kind: 'choice', choice: 0 }),
    ];
    expect(slideResults(check, responses)).toEqual({
      kind: 'choices',
      total: 3,
      counts: [1, 2],
      answer: 1,
    });
    expect(slideResults(poll, responses)).toMatchObject({ counts: [1, 2, 0], answer: null });
  });

  it('groups a word cloud’s words whatever their case, most given first, leaving out hidden ones', () => {
    const responses = [
      response('p1', { kind: 'text', text: 'Lava' }),
      response('p2', { kind: 'text', text: 'lava' }),
      response('p3', { kind: 'text', text: 'Ash' }),
      response('p4', { kind: 'text', text: 'rude' }, true),
    ];
    expect(slideResults(cloud, responses)).toEqual({
      kind: 'words',
      total: 4,
      words: [
        { word: 'Lava', count: 2 },
        { word: 'Ash', count: 1 },
      ],
    });
  });

  it('lists open answers and drawings, keeping hidden ones only when asked (the teacher’s own page)', () => {
    const responses = [
      response('p1', { kind: 'text', text: 'Because heat rises' }),
      response('p2', { kind: 'text', text: 'Hidden' }, true),
    ];
    expect(slideResults(open, responses)).toEqual({
      kind: 'texts',
      total: 2,
      answers: [{ participantId: 'p1', text: 'Because heat rises', hidden: false }],
    });
    expect(slideResults(open, responses, { withHidden: true })).toMatchObject({
      answers: [{ participantId: 'p1' }, { participantId: 'p2', hidden: true }],
    });
    const drawing = response('p1', { kind: 'drawing', strokes: [[1, 2]] });
    expect(slideResults(draw, [drawing])).toEqual({
      kind: 'drawings',
      total: 1,
      drawings: [{ participantId: 'p1', strokes: [[1, 2]], hidden: false }],
    });
  });

  it('counts each self-check rating', () => {
    const responses = [
      response('p1', { kind: 'rating', rating: 4 }),
      response('p2', { kind: 'rating', rating: 1 }),
    ];
    expect(slideResults(self, responses)).toEqual({
      kind: 'ratings',
      total: 2,
      counts: [1, 0, 0, 1],
    });
  });

  it('ignores an answer of another shape (the slide was edited before it was copied)', () => {
    expect(slideResults(poll, [response('p1', { kind: 'text', text: 'x' })])).toMatchObject({
      total: 0,
      counts: [0, 0, 0],
    });
  });
});

describe('a student in a lesson', () => {
  it('joins with a first name and can be removed', () => {
    const joined = joinLesson({
      id: 'p1' as LessonParticipantId,
      schoolId: 'school-1' as SchoolId,
      sessionId: 'lesson-1' as LessonSessionId,
      studentId: 'student-1' as StudentId,
      firstName: ' Ana ',
      tokenHash: 'hash',
      joinedAt: new Date(0),
    });
    expect(joined.ok && joined.value).toMatchObject({ firstName: 'Ana', removedAt: null });
    const removed = joined.ok ? removeParticipant(joined.value, new Date(5)) : null;
    expect(removed?.removedAt).toEqual(new Date(5));
  });
});
