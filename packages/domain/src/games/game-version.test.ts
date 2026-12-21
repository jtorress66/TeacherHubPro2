import { describe, expect, it } from 'vitest';
import type { GameId, GameVersionId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import type { GameContent } from './content.ts';
import type { Game } from './game.ts';
import type { QuestionItem } from './question-types.ts';
import {
  adaptableGameText,
  adaptedGame,
  checkAdaptedGameText,
  checkGameAdaptation,
  gameSourceKeyOf,
  gameVersionFor,
  isAdaptableGame,
  withoutGameStudents,
  type AdaptedGameText,
  type GameVersion,
} from './game-version.ts';

const gameOf = (content: GameContent): Game => ({
  id: 'game-1' as GameId,
  schoolId: 'school-1' as SchoolId,
  teacherId: 'teacher-1' as UserId,
  title: 'Planets',
  mode: 'all',
  content,
  language: 'en',
  classId: null,
  grading: {
    countAsGrade: false,
    method: 'best',
    points: 10,
    categoryId: null,
    assignmentId: null,
  },
  createdAt: new Date('2026-12-01T00:00:00Z'),
  updatedAt: new Date('2026-12-01T00:00:00Z'),
});

const quizItems: readonly QuestionItem[] = [
  {
    prompt: 'Which planet is closest to the Sun?',
    options: ['Mercury', 'Venus', 'Mars'],
    answer: 0,
    explanation: 'It has the smallest orbit.',
    standards: ['ESS.1'],
  },
  { type: 'typed', prompt: 'Name the red planet.', accepted: ['Mars'] },
  { type: 'slider', prompt: 'How many planets?', min: 0, max: 20, step: 1, answer: 8, margin: 0 },
  { type: 'poll', prompt: 'Which planet do you like most?', options: ['Earth', 'Saturn'] },
];
const quiz = gameOf({ kind: 'questions', items: quizItems });

const sentences = gameOf({
  kind: 'sentences',
  items: [
    { text: 'The Sun is a ___.', answer: 'star' },
    { text: 'Mars is the ___ planet.', answer: 'red' },
    { text: 'The Moon orbits the ___.', answer: 'Earth' },
  ],
});

const pairs = gameOf({
  kind: 'pairs',
  items: [
    { term: 'Sun', definition: 'A star' },
    { term: 'Moon', definition: 'Orbits Earth' },
    { term: 'Mars', definition: 'The red planet' },
    { term: 'Venus', definition: 'The hottest planet' },
  ],
});

const quizText: AdaptedGameText = {
  items: [
    {
      index: 0,
      text: 'Which **planet** is nearest to the Sun?',
      options: ['Mercury', 'Venus', 'Mars'],
    },
    { index: 1, text: 'Write the name of the **red** planet.', options: [] },
    { index: 2, text: 'How many **planets** are there?', options: [] },
    { index: 3, text: 'Which planet do you like best?', options: ['Earth', 'Saturn'] },
  ],
};

const version = (overrides: Partial<GameVersion> = {}): GameVersion => ({
  id: 'version-1' as GameVersionId,
  schoolId: 'school-1' as SchoolId,
  gameId: 'game-1' as GameId,
  areas: ['reading'],
  text: quizText,
  studentIds: ['ana' as StudentId],
  sourceKey: gameSourceKeyOf(quiz),
  approvedBy: 'teacher-1' as UserId,
  approvedAt: new Date('2026-12-21T00:00:00Z'),
  ...overrides,
});

describe('game versions', () => {
  it('adapts the wording of questions, statements, sentences and steps, never pairs or groups', () => {
    expect(isAdaptableGame(quiz)).toBe(true);
    expect(isAdaptableGame(sentences)).toBe(true);
    expect(isAdaptableGame(pairs)).toBe(false);
    expect(adaptableGameText(pairs)).toBeNull();
    expect(
      isAdaptableGame(gameOf({ kind: 'groups', items: [{ name: 'A', members: ['a', 'b'] }] })),
    ).toBe(false);
  });

  it('gives the AI the wording only: no answers, accepted answers, explanations or standards', () => {
    const text = adaptableGameText(quiz);
    expect(text).toEqual({
      kind: 'questions',
      items: [
        {
          index: 0,
          text: 'Which planet is closest to the Sun?',
          options: ['Mercury', 'Venus', 'Mars'],
        },
        { index: 1, text: 'Name the red planet.', options: [] },
        { index: 2, text: 'How many planets?', options: [] },
        { index: 3, text: 'Which planet do you like most?', options: ['Earth', 'Saturn'] },
      ],
    });
    expect(JSON.stringify(text)).not.toMatch(/smallest orbit|ESS\.1|"answer"|accepted/u);
    expect(adaptableGameText(sentences)?.items[0]).toEqual({
      index: 0,
      text: 'The Sun is a ___.',
      options: [],
    });
  });

  it('keeps the answers, their positions, pictures, explanations and standards', () => {
    const adapted = adaptedGame(quiz, quizText);
    expect(adapted.content).toEqual({
      kind: 'questions',
      items: [
        {
          prompt: 'Which **planet** is nearest to the Sun?',
          options: ['Mercury', 'Venus', 'Mars'],
          answer: 0,
          explanation: 'It has the smallest orbit.',
          standards: ['ESS.1'],
        },
        { type: 'typed', prompt: 'Write the name of the **red** planet.', accepted: ['Mars'] },
        {
          type: 'slider',
          prompt: 'How many **planets** are there?',
          min: 0,
          max: 20,
          step: 1,
          answer: 8,
          margin: 0,
        },
        {
          type: 'poll',
          prompt: 'Which planet do you like best?',
          options: ['Earth', 'Saturn'],
        },
      ],
    });
    expect({ ...adapted, content: quiz.content }).toEqual(quiz);
    const steps = gameOf({ kind: 'steps', items: ['Wake up', 'Get dressed', 'Eat breakfast'] });
    expect(
      adaptedGame(steps, {
        items: [
          { index: 0, text: 'Wake **up**', options: [] },
          { index: 1, text: 'Put on clothes', options: [] },
          { index: 2, text: 'Eat food', options: [] },
        ],
      }).content,
    ).toEqual({ kind: 'steps', items: ['Wake **up**', 'Put on clothes', 'Eat food'] });
  });

  it('accepts only the same items in order, the same number of choices, and a valid game', () => {
    expect(checkGameAdaptation(quiz, quizText)).toEqual({ ok: true, value: quizText });
    const changed = (items: AdaptedGameText['items']) => checkGameAdaptation(quiz, { items });
    expect(changed(quizText.items.slice(1))).toEqual({ ok: false, error: 'items_changed' });
    expect(changed([...quizText.items].reverse())).toEqual({ ok: false, error: 'items_changed' });
    expect(
      changed(quizText.items.map((item, i) => (i === 0 ? { ...item, options: ['A', 'B'] } : item))),
    ).toEqual({ ok: false, error: 'choices_changed' });
    expect(
      changed(quizText.items.map((item, i) => (i === 1 ? { ...item, text: '  ' } : item))),
    ).toEqual({ ok: false, error: 'blank_text' });
    expect(
      changed(
        quizText.items.map((item, i) => (i === 1 ? { ...item, text: 'x'.repeat(301) } : item)),
      ),
    ).toEqual({ ok: false, error: 'too_long' });
    expect(
      changed(
        quizText.items.map((item, i) =>
          i === 0 ? { ...item, options: ['Mercury', 'mercury', 'Mars'] } : item,
        ),
      ),
    ).toEqual({ ok: false, error: 'invalid_items' });
    expect(
      changed(
        quizText.items.map((item, i) =>
          i === 1 ? { ...item, text: 'For students with dyslexia: name the red planet.' } : item,
        ),
      ),
    ).toEqual({ ok: false, error: 'names_a_condition' });
  });

  it('keeps one blank in each sentence, without the answer in it', () => {
    const items = (texts: readonly string[]) => ({
      items: texts.map((text, index) => ({ index, text, options: [] })),
    });
    const fine = items([
      'The **Sun** is a ___.',
      'Mars is the ___ planet.',
      'The Moon goes around ___.',
    ]);
    expect(checkGameAdaptation(sentences, fine).ok).toBe(true);
    expect(
      checkGameAdaptation(
        sentences,
        items(['The Sun is a star.', 'Mars is the ___ planet.', 'x ___']),
      ),
    ).toEqual({ ok: false, error: 'invalid_items' });
    expect(
      checkGameAdaptation(
        sentences,
        items(['The Sun, a star, is a ___.', 'Mars is the ___ planet.', 'x ___']),
      ),
    ).toEqual({ ok: false, error: 'invalid_items' });
  });

  it('checks the wording alone against what the AI was given', () => {
    const original = adaptableGameText(sentences);
    if (original === null) throw new Error('sentences are adaptable');
    const worded = (text: string) => ({
      items: original.items.map((item) => (item.index === 0 ? { ...item, text } : item)),
    });
    expect(checkAdaptedGameText(original, worded('The **Sun** is a ___.')).ok).toBe(true);
    expect(checkAdaptedGameText(original, worded('The Sun is a star.'))).toEqual({
      ok: false,
      error: 'invalid_items',
    });
    expect(checkAdaptedGameText(original, worded('The ___ is a ___.'))).toEqual({
      ok: false,
      error: 'invalid_items',
    });
  });

  it('applies a version only to its students, while the original wording is unchanged', () => {
    const ana = 'ana' as StudentId;
    const ben = 'ben' as StudentId;
    expect(gameVersionFor(quiz, [version()], ana)?.id).toBe('version-1');
    expect(gameVersionFor(quiz, [version()], ben)).toBeNull();
    const reworded = gameOf({
      kind: 'questions',
      items: quizItems.map((item, i) =>
        i === 1 ? { ...item, prompt: 'Name the planet that looks red.' } : item,
      ),
    });
    expect(gameSourceKeyOf(reworded)).not.toBe(gameSourceKeyOf(quiz));
    expect(gameVersionFor(reworded, [version()], ana)).toBeNull();
    // Answers, explanations and standards are not wording: changing them keeps the version.
    const reanswered = gameOf({
      kind: 'questions',
      items: quizItems.map((item, i) =>
        i === 0 ? ({ ...item, answer: 1, explanation: 'New.' } as QuestionItem) : item,
      ),
    });
    expect(gameSourceKeyOf(reanswered)).toBe(gameSourceKeyOf(quiz));
    expect(withoutGameStudents(version({ studentIds: [ana, ben] }), [ana]).studentIds).toEqual([
      ben,
    ]);
  });
});
