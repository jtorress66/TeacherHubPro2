import { describe, expect, it } from 'vitest';
import { blankSlide, type Slide } from '../presentations/presentation.ts';
import type { LessonParticipantId, LessonSessionId, SchoolId, StudentId } from '../shared/ids.ts';
import { anonymousLesson, scrubNames } from './lesson-misconceptions.ts';
import type { LessonParticipant, LessonResponse, ResponseAnswer } from './lesson-response.ts';

const slides: readonly Slide[] = [
  blankSlide('title', 'Nouns'),
  {
    ...blankSlide('content', 'Check'),
    activity: {
      kind: 'quick_check',
      prompt: 'Which word is a noun?',
      options: ['run', 'girl'],
      answer: 1,
    },
  },
  {
    ...blankSlide('content', 'Your turn'),
    activity: { kind: 'open_answer', prompt: 'Name a noun in our classroom.' },
  },
  { ...blankSlide('content', 'Draw'), activity: { kind: 'draw', prompt: 'Draw a noun.' } },
  {
    ...blankSlide('content', 'How sure?'),
    activity: { kind: 'self_check', prompt: 'How well do you know nouns?' },
  },
  { ...blankSlide('content', 'Words'), activity: { kind: 'word_cloud', prompt: 'One noun?' } },
];

const person = (id: string, firstName: string, minute: number): LessonParticipant => ({
  id: id as LessonParticipantId,
  schoolId: 'school-a' as SchoolId,
  sessionId: 'lesson-1' as LessonSessionId,
  studentId: `student-${id}` as StudentId,
  firstName,
  tokenHash: `hash-${id}`,
  joinedAt: new Date(Date.UTC(2026, 11, 12, 14, minute)),
  removedAt: null,
});

const answer = (
  participant: string,
  slide: number,
  given: ResponseAnswer,
  hidden = false,
): LessonResponse => ({
  schoolId: 'school-a' as SchoolId,
  sessionId: 'lesson-1' as LessonSessionId,
  participantId: participant as LessonParticipantId,
  slide,
  answer: given,
  hidden,
  answeredAt: new Date(Date.UTC(2026, 11, 12, 14, 30)),
});

// Listed out of join order on purpose: numbers follow who joined first.
const people = [person('p2', 'Ben', 2), person('p1', 'Ana', 1), person('p3', 'Luz', 3)];

describe('the anonymous lesson the AI reads', () => {
  it('numbers students by when they joined, the same on every slide, and keeps who is who out of it', () => {
    const lesson = anonymousLesson(slides, people, [
      answer('p1', 1, { kind: 'choice', choice: 1 }),
      answer('p2', 1, { kind: 'choice', choice: 0 }),
      answer('p2', 2, { kind: 'text', text: 'the board' }),
    ]);
    expect(lesson.students).toEqual([
      { number: 1, participantId: 'p1' },
      { number: 2, participantId: 'p2' },
      { number: 3, participantId: 'p3' },
    ]);
    expect(lesson.studentCount).toBe(3);
    expect(lesson.slides[0]).toEqual({
      slide: 2,
      title: 'Check',
      kind: 'quick_check',
      prompt: 'Which word is a noun?',
      options: ['A. run', 'B. girl'],
      rightAnswer: 'B. girl',
      answers: [
        { student: 1, answer: 'B. girl' },
        { student: 2, answer: 'A. run' },
      ],
    });
    expect(lesson.slides[1]?.answers).toEqual([{ student: 2, answer: 'the board' }]);
    const sent = JSON.stringify(lesson.slides);
    for (const word of ['Ana', 'Ben', 'Luz', 'p1', 'p2', 'student-']) {
      expect(sent).not.toContain(word);
    }
  });

  it('leaves out answers the teacher hid, and slides nobody answered', () => {
    const lesson = anonymousLesson(slides, people, [
      answer('p1', 2, { kind: 'text', text: 'something rude' }, true),
      answer('p3', 4, { kind: 'rating', rating: 2 }),
    ]);
    expect(lesson.slides).toEqual([
      {
        slide: 5,
        title: 'How sure?',
        kind: 'self_check',
        prompt: 'How well do you know nouns?',
        answers: [{ student: 3, answer: 2 }],
      },
    ]);
  });

  it('sends drawings only as a count, never the pictures', () => {
    const lesson = anonymousLesson(slides, people, [
      answer('p1', 3, { kind: 'drawing', strokes: [[10, 20, 30, 40]] }),
      answer('p2', 3, { kind: 'drawing', strokes: [[50, 60]] }),
    ]);
    expect(lesson.slides).toEqual([
      { slide: 4, title: 'Draw', kind: 'draw', prompt: 'Draw a noun.', answers: [], drawings: 2 },
    ]);
  });

  it('swaps a classmate’s first name typed in an answer for their number', () => {
    const lesson = anonymousLesson(slides, people, [
      answer('p1', 2, { kind: 'text', text: 'Ben’s backpack and LUZ' }),
      answer('p2', 5, { kind: 'text', text: 'Anaconda' }),
    ]);
    expect(lesson.slides.map((s) => s.answers[0]?.answer)).toEqual([
      'Student 2’s backpack and Student 3',
      'Anaconda',
    ]);
  });

  it('has nothing to read when no one answered an activity', () => {
    expect(anonymousLesson(slides, people, []).slides).toEqual([]);
  });
});

describe('scrubbing names from text', () => {
  it('replaces whole names only, in any letter case, accents included', () => {
    expect(scrubNames('José y josé con Joséfina', [{ name: 'José', number: 4 }])).toBe(
      'Student 4 y Student 4 con Joséfina',
    );
  });

  it('treats characters with special meaning in patterns as plain letters', () => {
    expect(scrubNames('Hi A.J. and AxJ', [{ name: 'A.J.', number: 1 }])).toBe(
      'Hi Student 1 and AxJ',
    );
  });

  it('ignores one-letter names, which would match ordinary words', () => {
    expect(scrubNames('a cat', [{ name: 'A', number: 1 }])).toBe('a cat');
  });
});
