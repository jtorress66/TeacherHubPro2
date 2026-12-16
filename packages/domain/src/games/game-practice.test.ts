import { describe, expect, it } from 'vitest';
import type { ContentOf, GameContent } from './content.ts';
import { optionsOf } from './question-types.ts';
import { missedItems, practiceModeOf, practisedItems } from './game-practice.ts';
import { seededRandom, shuffle, shuffledOrder } from './random.ts';
import { fillBlanksMode } from './modes/fill-blanks.ts';
import { flashcardsMode, matchingMode, memoryMode } from './modes/pair-modes.ts';
import { quizMode, timeAttackMode } from './modes/quiz.ts';
import { trueFalseMode } from './modes/true-false.ts';
import { wordSearchMode } from './modes/word-search.ts';
import { crosswordMode } from './modes/crossword.ts';
import { dragDropMode, sequenceMode } from './modes/order-modes.ts';

const questions: ContentOf<'questions'> = {
  kind: 'questions',
  items: [
    { prompt: 'Largest?', options: ['Mars', 'Jupiter'], answer: 1 },
    { prompt: 'Closest?', options: ['Mercury', 'Earth'], answer: 0 },
    { prompt: 'Red?', options: ['Saturn', 'Mars'], answer: 1 },
    { type: 'poll', prompt: 'Favourite?', options: ['Mars', 'Saturn'] },
  ],
};

const pairs: ContentOf<'pairs'> = {
  kind: 'pairs',
  items: [
    { term: 'Sun', definition: 'Our star' },
    { term: 'Moon', definition: 'Earth’s satellite' },
    { term: 'Comet', definition: 'Icy body with a tail' },
    { term: 'Orbit', definition: 'Path around a body' },
    { term: 'Planet', definition: 'Travels around a star' },
  ],
};

const statements: ContentOf<'statements'> = {
  kind: 'statements',
  items: [
    { statement: 'The Sun is a star.', isTrue: true },
    { statement: 'The Moon is a planet.', isTrue: false },
    { statement: 'Mars is red.', isTrue: true },
  ],
};

const sentences: ContentOf<'sentences'> = {
  kind: 'sentences',
  items: [
    { text: 'The ___ is hot.', answer: 'Sun' },
    { text: 'The ___ orbits Earth.', answer: 'Moon' },
    { text: 'A ___ has a tail.', answer: 'comet' },
  ],
};

/** The solved answers with the round positions in `wrong` spoiled. */
function answersWith(
  mode: typeof quizMode | typeof trueFalseMode | typeof fillBlanksMode,
  content: GameContent,
  seed: number,
  wrong: readonly number[],
  spoil: (answer: unknown) => unknown,
): unknown[] {
  const solved = mode.solve(content, seed) as unknown[];
  return solved.map((answer, index) => (wrong.includes(index) ? spoil(answer) : answer));
}

describe('shuffledOrder', () => {
  it('shuffles the same way as shuffling the items, so old seeds rebuild the same rounds', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    for (const seed of [1, 7, 42]) {
      const order = shuffledOrder(items.length, seededRandom(seed));
      expect(order.map((index) => items[index])).toEqual(shuffle(items, seededRandom(seed)));
    }
  });
});

describe('order: which game item each round place shows', () => {
  it('follows the shuffle in quiz, true/false, fill in the blanks, flashcards and matching', () => {
    const view = quizMode.prepare(questions, 5);
    const order = quizMode.order(questions, 5) ?? [];
    expect(view.questions.map((q) => q.prompt)).toEqual(
      order.map((index) => questions.items[index]?.prompt),
    );
    const cards = flashcardsMode.prepare(pairs, 3).cards.map((card) => card.term);
    expect(cards).toEqual((flashcardsMode.order(pairs, 3) ?? []).map((i) => pairs.items[i]?.term));
    const terms = matchingMode.prepare(pairs, 8).terms;
    expect(terms).toEqual((matchingMode.order(pairs, 8) ?? []).map((i) => pairs.items[i]?.term));
    const shown = trueFalseMode.prepare(statements, 2).statements;
    expect(shown).toEqual(
      (trueFalseMode.order(statements, 2) ?? []).map((i) => statements.items[i]?.statement),
    );
    expect(fillBlanksMode.order(sentences, 4)).toHaveLength(3);
  });

  it('is null for modes where one mistake is not one item', () => {
    for (const mode of [memoryMode, wordSearchMode, crosswordMode, sequenceMode] as const) {
      expect(mode.order(pairs, 1)).toBeNull();
    }
  });
});

describe('missedItems', () => {
  it('names the game items answered wrong, in the game’s order, and never a poll', () => {
    const order = quizMode.order(questions, 11) ?? [];
    const wrongPlaces = [order.indexOf(2), order.indexOf(0), order.indexOf(3)];
    const answers = answersWith(quizMode, questions, 11, wrongPlaces, () => -1);
    expect(missedItems(quizMode, questions, 11, answers)).toEqual([0, 2]);
  });

  it('counts unanswered items as missed (time ran out)', () => {
    expect(missedItems(timeAttackMode, questions, 4, [])).toEqual([0, 1, 2]);
  });

  it('is empty when everything was right, and null for a mode without practice', () => {
    const solved = trueFalseMode.solve(statements, 6);
    expect(missedItems(trueFalseMode, statements, 6, solved)).toEqual([]);
    expect(missedItems(memoryMode, pairs, 6, [])).toBeNull();
  });
});

describe('focus: a practice round of only some items', () => {
  it('keeps only the chosen items, and a round of them shows just those', () => {
    const focused = quizMode.focus(questions, [2, 0]);
    expect(focused?.items.map((item) => (item as { prompt: string }).prompt)).toEqual([
      'Largest?',
      'Red?',
    ]);
    const view = quizMode.prepare(focused ?? questions, 3);
    expect(view.questions.map((q) => q.prompt).sort()).toEqual(['Largest?', 'Red?']);
  });

  it('turns pairs into questions first, so practice questions keep their wrong options', () => {
    const focused = quizMode.focus(pairs, [1]);
    expect(focused?.kind).toBe('questions');
    const view = quizMode.prepare(focused ?? pairs, 9);
    expect(view.questions).toHaveLength(1);
    expect(view.questions[0]?.prompt).toBe('Moon');
    expect(optionsOf(view.questions[0] ?? {})).toHaveLength(4);
  });

  it('refuses no items, repeats, or numbers outside the game', () => {
    expect(quizMode.focus(questions, [])).toBeNull();
    expect(quizMode.focus(questions, [1, 1])).toBeNull();
    expect(quizMode.focus(questions, [4])).toBeNull();
    expect(quizMode.focus(questions, [-1])).toBeNull();
    expect(quizMode.focus(questions, [0.5])).toBeNull();
    expect(memoryMode.focus(pairs, [0])).toBeNull();
  });
});

describe('practisedItems', () => {
  it('maps a practice round’s misses back to the game’s own item numbers', () => {
    const focus = [3, 0, 2] as const;
    const focused = trueFalseMode.focus(
      {
        kind: 'statements',
        items: [...statements.items, { statement: 'Ice is hot.', isTrue: false }],
      },
      focus,
    );
    expect(focused).not.toBeNull();
    const content = focused ?? statements;
    const order = trueFalseMode.order(content, 1) ?? [];
    // The practice keeps the game's order (items 0, 2, 3), so game item 2 is practice item 1.
    const answers = (trueFalseMode.solve(content, 1) as boolean[]).map((truth, place) =>
      order[place] === 1 ? !truth : truth,
    );
    expect(practisedItems(focus, missedItems(trueFalseMode, content, 1, answers) ?? [])).toEqual([
      2,
    ]);
  });
});

describe('practiceModeOf', () => {
  it('practises time attack as a quiz without the clock, and other modes as themselves', () => {
    expect(practiceModeOf('time_attack')).toBe('quiz');
    expect(practiceModeOf('matching')).toBe('matching');
  });
});

describe('sort into groups: practice by group', () => {
  const groups: ContentOf<'groups'> = {
    kind: 'groups',
    items: [
      { name: 'Mammals', members: ['Cat', 'Dog'] },
      { name: 'Birds', members: ['Owl', 'Hen'] },
      { name: 'Fish', members: ['Cod', 'Eel'] },
    ],
  };
  const groupOf = (member: string) => groups.items.findIndex((g) => g.members.includes(member));
  /** The answers that put every item in its group, except the ones named. */
  const sortedExcept = (content: ContentOf<'groups'>, seed: number, wrong: readonly string[]) => {
    const view = dragDropMode.prepare(content, seed);
    return view.items.map((item) =>
      wrong.includes(item) ? -1 : view.groups.indexOf(groups.items[groupOf(item)]?.name ?? ''),
    );
  };

  it('numbers each shown item by the game group it belongs to', () => {
    const view = dragDropMode.prepare(groups, 5);
    expect(dragDropMode.order(groups, 5)).toEqual(view.items.map(groupOf));
  });

  it('misses each group once, whatever number of its items went wrong', () => {
    const answers = sortedExcept(groups, 5, ['Cat', 'Dog', 'Cod']);
    expect(missedItems(dragDropMode, groups, 5, answers)).toEqual([0, 2]);
  });

  it('practises the missed groups’ items while keeping every group to sort into', () => {
    const focused = dragDropMode.focus(groups, [2]);
    const view = dragDropMode.prepare(focused ?? groups, 7);
    expect([...view.groups].sort()).toEqual(['Birds', 'Fish', 'Mammals']);
    expect([...view.items].sort()).toEqual(['Cod', 'Eel']);
  });

  it('keeps the game’s group numbers for a practice round’s misses', () => {
    const focused = dragDropMode.focus(groups, [0, 2]);
    expect(focused).not.toBeNull();
    const content = (focused ?? groups) as ContentOf<'groups'>;
    const missed = missedItems(dragDropMode, content, 3, sortedExcept(content, 3, ['Eel'])) ?? [];
    expect(dragDropMode.practised([0, 2], missed)).toEqual([2]);
  });
});
