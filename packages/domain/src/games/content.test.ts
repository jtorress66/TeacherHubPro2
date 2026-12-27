import { describe, expect, it } from 'vitest';
import { errorOf, valueOf } from '../test-support.ts';
import { contentLabels, validateContent, type GameContent } from './content.ts';

const questions: GameContent = {
  kind: 'questions',
  items: [
    { prompt: 'Largest planet?', options: ['Mars', 'Jupiter', 'Venus'], answer: 1 },
    { prompt: 'Closest to the Sun?', options: ['Mercury', 'Earth'], answer: 0 },
    { prompt: 'The red planet?', options: ['Saturn', 'Mars', 'Neptune', 'Uranus'], answer: 1 },
  ],
};

const pairs: GameContent = {
  kind: 'pairs',
  items: [
    { term: 'Sun', definition: 'The star at the centre' },
    { term: 'Moon', definition: 'Earth’s natural satellite' },
    { term: 'Comet', definition: 'Ice that grows a tail' },
    { term: 'Orbit', definition: 'A curved path around a body' },
  ],
};

describe('validateContent', () => {
  it('accepts good content and trims its text', () => {
    const padded: GameContent = {
      kind: 'steps',
      items: ['  Plant the seed ', 'Water it', 'Watch it grow'],
    };
    expect(valueOf(validateContent(padded))).toEqual({
      kind: 'steps',
      items: ['Plant the seed', 'Water it', 'Watch it grow'],
    });
    expect(valueOf(validateContent(questions))).toEqual(questions);
  });

  it('needs enough items for each kind', () => {
    expect(errorOf(validateContent({ ...questions, items: questions.items.slice(0, 2) }))).toEqual({
      field: 'items',
      code: 'too_short',
    });
    expect(errorOf(validateContent({ ...pairs, items: pairs.items.slice(0, 3) }))).toEqual({
      field: 'items',
      code: 'too_short',
    });
    expect(
      errorOf(
        validateContent({ kind: 'groups', items: [{ name: 'Mammals', members: ['Cat', 'Dog'] }] }),
      ),
    ).toEqual({ field: 'items', code: 'too_short' });
  });

  it('allows at most 30 items', () => {
    const many = Array.from({ length: 31 }, (_, i) => `Step ${String(i)}`);
    expect(errorOf(validateContent({ kind: 'steps', items: many }))).toEqual({
      field: 'items',
      code: 'too_long',
    });
  });

  it('rejects placeholder text anywhere, in any case', () => {
    for (const filler of [
      'TODO',
      'Lorem ipsum dolor',
      'your answer here',
      'Option A',
      '[insert]',
    ]) {
      const item = { prompt: filler, options: ['Mars', 'Earth'], answer: 0 };
      expect(errorOf(validateContent({ ...questions, items: [...questions.items, item] }))).toEqual(
        {
          field: 'items.3',
          code: 'not_allowed',
        },
      );
    }
  });

  it('rejects a TODO note left in a text, however it is written', () => {
    for (const filler of ['TODO: write this', 'todo: add a question', 'A star. TODO', '[TODO]']) {
      const item = { prompt: filler, options: ['Mars', 'Earth'], answer: 0 };
      expect(
        errorOf(validateContent({ ...questions, items: [...questions.items, item] })).code,
      ).toBe('not_allowed');
    }
  });

  it('keeps the everyday word "todo" of Spanish and Portuguese ("all", "a whole")', () => {
    for (const prompt of [
      '¿Qué parte de todo el pastel queda?',
      'Uma fração é uma parte de um todo.',
      'Todo número par termina em 0, 2, 4, 6 ou 8?',
      'O TODO tem quatro partes iguais. Quantas estão pintadas?',
      'TODO TRIÁNGULO TIENE TRES LADOS. ¿CIERTO?',
      'Sobre todo: ¿qué fracción es mayor?',
    ]) {
      const item = { prompt, options: ['Todo', 'Nada'], answer: 0 };
      const checked = validateContent({ ...questions, items: [...questions.items, item] });
      expect(checked.ok, prompt).toBe(true);
    }
  });

  it('a question needs 2 to 6 different options and a correct answer among them', () => {
    const withItem = (item: { prompt: string; options: string[]; answer: number }) =>
      validateContent({ ...questions, items: [...questions.items, item] });

    expect(errorOf(withItem({ prompt: 'Biggest?', options: ['Mars'], answer: 0 }))).toEqual({
      field: 'items.3.options',
      code: 'too_short',
    });
    const seven = ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7'];
    expect(errorOf(withItem({ prompt: 'Biggest?', options: seven, answer: 0 }))).toEqual({
      field: 'items.3.options',
      code: 'too_long',
    });
    expect(
      errorOf(withItem({ prompt: 'Biggest?', options: ['Mars', ' mars'], answer: 0 })),
    ).toEqual({ field: 'items.3.options', code: 'duplicate' });
    expect(
      errorOf(withItem({ prompt: 'Biggest?', options: ['Mars', 'Earth'], answer: 2 })),
    ).toEqual({ field: 'items.3.answer', code: 'out_of_range' });
    expect(errorOf(withItem({ prompt: 'Biggest?', options: ['Mars', ''], answer: 0 }))).toEqual({
      field: 'items.3.options',
      code: 'required',
    });
  });

  it('a statement needs text and a true or false answer', () => {
    const statements: GameContent = {
      kind: 'statements',
      items: [
        { statement: 'The Sun is a star', isTrue: true },
        { statement: 'The Moon is a planet', isTrue: false },
        { statement: '  ', isTrue: true },
      ],
    };
    expect(errorOf(validateContent(statements))).toEqual({ field: 'items.2', code: 'required' });
  });

  it('a sentence has exactly one blank, and its answer is not already in it', () => {
    const sentences = (text: string, answer = 'Jupiter'): GameContent => ({
      kind: 'sentences',
      items: [
        { text: 'The Sun is a ___.', answer: 'star' },
        { text: '___ is the red planet.', answer: 'Mars' },
        { text, answer },
      ],
    });

    expect(valueOf(validateContent(sentences('___ is the largest planet.'))).items).toHaveLength(3);
    expect(errorOf(validateContent(sentences('Jupiter is the largest planet.')))).toEqual({
      field: 'items.2.text',
      code: 'invalid_format',
    });
    expect(errorOf(validateContent(sentences('___ and ___ are planets.')))).toEqual({
      field: 'items.2.text',
      code: 'invalid_format',
    });
    expect(errorOf(validateContent(sentences('___, also called Jupiter, is big.')))).toEqual({
      field: 'items.2.answer',
      code: 'not_allowed',
    });
    expect(errorOf(validateContent(sentences('___ is big.', ' ')))).toEqual({
      field: 'items.2.answer',
      code: 'required',
    });
  });

  it('pairs need different terms', () => {
    const duplicate = { term: ' sun', definition: 'Again' };
    expect(errorOf(validateContent({ ...pairs, items: [...pairs.items, duplicate] }))).toEqual({
      field: 'items.4.term',
      code: 'duplicate',
    });
    expect(
      errorOf(
        validateContent({ ...pairs, items: [...pairs.items, { term: 'Star', definition: '' }] }),
      ),
    ).toEqual({ field: 'items.4.definition', code: 'required' });
  });

  it('steps must all be different', () => {
    expect(errorOf(validateContent({ kind: 'steps', items: ['Mix', 'Bake', 'mix'] }))).toEqual({
      field: 'items.2',
      code: 'duplicate',
    });
  });

  it('groups need names, two or more members each, and no member in two groups', () => {
    const groups = (second: { name: string; members: string[] }): GameContent => ({
      kind: 'groups',
      items: [{ name: 'Mammals', members: ['Cat', 'Dog'] }, second],
    });

    expect(valueOf(validateContent(groups({ name: 'Birds', members: ['Owl', 'Hen'] }))).kind).toBe(
      'groups',
    );
    expect(errorOf(validateContent(groups({ name: 'Birds', members: ['Owl'] })))).toEqual({
      field: 'items.1.members',
      code: 'too_short',
    });
    expect(errorOf(validateContent(groups({ name: 'Birds', members: ['Owl', 'cat'] })))).toEqual({
      field: 'items.1.members',
      code: 'duplicate',
    });
    expect(errorOf(validateContent(groups({ name: 'mammals', members: ['Owl', 'Hen'] })))).toEqual({
      field: 'items.1.name',
      code: 'duplicate',
    });
    expect(errorOf(validateContent(groups({ name: '', members: ['Owl', 'Hen'] })))).toEqual({
      field: 'items.1.name',
      code: 'required',
    });
  });

  it('rejects over-long text', () => {
    const long = 'x'.repeat(301);
    expect(errorOf(validateContent({ kind: 'steps', items: ['Mix', 'Bake', long] }))).toEqual({
      field: 'items.2',
      code: 'too_long',
    });
  });
});

describe('contentLabels', () => {
  it('gives one short label per item of any kind', () => {
    expect(contentLabels(questions)).toEqual([
      'Largest planet?',
      'Closest to the Sun?',
      'The red planet?',
    ]);
    expect(contentLabels(pairs)).toEqual(['Sun', 'Moon', 'Comet', 'Orbit']);
    expect(contentLabels({ kind: 'steps', items: ['Mix', 'Bake'] })).toEqual(['Mix', 'Bake']);
    expect(
      contentLabels({ kind: 'statements', items: [{ statement: 'Hot', isTrue: true }] }),
    ).toEqual(['Hot']);
    expect(contentLabels({ kind: 'sentences', items: [{ text: 'A ___.', answer: 'b' }] })).toEqual([
      'A ___.',
    ]);
    expect(contentLabels({ kind: 'groups', items: [{ name: 'Birds', members: [] }] })).toEqual([
      'Birds',
    ]);
  });
});

describe('validateContent with pictures', () => {
  const map = { id: 'pic-1', alt: ' A map with Ponce marked ' };
  const kept = { picture: { id: 'pic-1', alt: 'A map with Ponce marked' } };
  const planets = [
    { prompt: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 1 },
    { prompt: 'The red planet?', options: ['Saturn', 'Mars'], answer: 1 },
  ];

  it('keeps a question’s, statement’s, sentence’s and pair’s picture with its trimmed description', () => {
    const quiz = valueOf(
      validateContent({
        kind: 'questions',
        items: [
          { prompt: 'Where is Ponce?', options: ['South', 'North'], answer: 0, picture: map },
          ...planets,
        ],
      }),
    );
    expect(quiz.items[0]).toMatchObject(kept);
    expect(quiz.items[1]).not.toHaveProperty('picture');

    const statements: GameContent = {
      kind: 'statements',
      items: [
        { statement: 'Ponce is on the south coast', isTrue: true, picture: map },
        { statement: 'San Juan is inland', isTrue: false },
        { statement: 'Mayagüez is in the west', isTrue: true },
      ],
    };
    expect(valueOf(validateContent(statements)).items[0]).toMatchObject(kept);

    const sentences: GameContent = {
      kind: 'sentences',
      items: [
        { text: 'Ponce is on the ___ coast', answer: 'south', picture: map },
        { text: 'Water boils at ___ degrees', answer: '100' },
        { text: 'The ___ is our star', answer: 'Sun' },
      ],
    };
    expect(valueOf(validateContent(sentences)).items[0]).toMatchObject(kept);

    const pictured: GameContent = {
      kind: 'pairs',
      items: [
        { term: 'Ponce', definition: 'A city on the south coast', picture: map },
        { term: 'Moon', definition: 'Earth’s natural satellite' },
        { term: 'Comet', definition: 'Ice that grows a tail' },
        { term: 'Orbit', definition: 'A curved path around a body' },
      ],
    };
    expect(valueOf(validateContent(pictured)).items[0]).toMatchObject(kept);
  });

  it('refuses a picture with no description, naming the item it is on', () => {
    const content: GameContent = {
      kind: 'questions',
      items: [
        planets[0] ?? { prompt: '', options: [], answer: 0 },
        {
          prompt: 'Where is Ponce?',
          options: ['South', 'North'],
          answer: 0,
          picture: { id: 'pic-2', alt: '' },
        },
        planets[1] ?? { prompt: '', options: [], answer: 0 },
      ],
    };
    expect(errorOf(validateContent(content))).toEqual({
      field: 'items.1.picture.alt',
      code: 'required',
    });
  });
});

describe('validateContent with standards', () => {
  it('keeps each item’s standards trimmed, once each, and drops an empty list', () => {
    const checked = valueOf(
      validateContent({
        kind: 'questions',
        items: [
          {
            prompt: 'Where is Ponce?',
            options: ['South', 'North'],
            answer: 0,
            standards: [' 6.G.1 ', '6.G.1', '', 'CCSS.Math.Content.6.RP.A.1'],
          },
          { prompt: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 1, standards: ['  '] },
          { prompt: 'The red planet?', options: ['Saturn', 'Mars'], answer: 1 },
        ],
      }),
    );
    expect(checked.items[0]).toMatchObject({ standards: ['6.G.1', 'CCSS.Math.Content.6.RP.A.1'] });
    expect(checked.items[1]).not.toHaveProperty('standards');
  });

  it('refuses more than five standards on an item, or a code with a space', () => {
    const tagged = (standards: string[]): GameContent => ({
      kind: 'groups',
      items: [
        { name: 'Birds', members: ['Owl', 'Hawk'], standards },
        { name: 'Fish', members: ['Cod', 'Eel'] },
      ],
    });
    expect(errorOf(validateContent(tagged(['1', '2', '3', '4', '5', '6'])))).toEqual({
      field: 'items.0.standards',
      code: 'out_of_range',
    });
    expect(errorOf(validateContent(tagged(['6.G.1 6.G.2'])))).toEqual({
      field: 'items.0.standards',
      code: 'invalid_format',
    });
  });
});

describe('validateContent with explanations', () => {
  it('keeps a trimmed explanation on questions, statements and sentences, and drops a blank one', () => {
    const checked = valueOf(
      validateContent({
        kind: 'questions',
        items: [
          {
            prompt: 'Largest planet?',
            options: ['Mars', 'Jupiter'],
            answer: 1,
            explanation: '  Jupiter is more than twice as massive as all other planets together. ',
          },
          {
            prompt: 'Closest to the Sun?',
            options: ['Mercury', 'Earth'],
            answer: 0,
            explanation: ' ',
          },
          { prompt: 'The red planet?', options: ['Saturn', 'Mars'], answer: 1 },
        ],
      }),
    );
    expect(checked.items[0]).toMatchObject({
      explanation: 'Jupiter is more than twice as massive as all other planets together.',
    });
    expect(checked.items[1]).not.toHaveProperty('explanation');

    const statements = valueOf(
      validateContent({
        kind: 'statements',
        items: [
          { statement: 'The Sun is a star.', isTrue: true, explanation: 'It makes its own light.' },
          { statement: 'Mars is blue.', isTrue: false },
          { statement: 'Earth has one moon.', isTrue: true },
        ],
      }),
    );
    expect(statements.items[0]).toMatchObject({ explanation: 'It makes its own light.' });

    const sentences = valueOf(
      validateContent({
        kind: 'sentences',
        items: [
          { text: 'Water boils at ___ °C.', answer: '100', explanation: 'At sea level.' },
          { text: 'The ___ is our star.', answer: 'Sun' },
          { text: 'Plants need ___ to grow.', answer: 'light' },
        ],
      }),
    );
    expect(sentences.items[0]).toMatchObject({ explanation: 'At sea level.' });
  });

  it('refuses an explanation that is too long or left as a placeholder', () => {
    const explained = (explanation: string): GameContent => ({
      kind: 'statements',
      items: [
        { statement: 'The Sun is a star.', isTrue: true },
        { statement: 'Mars is blue.', isTrue: false, explanation },
        { statement: 'Earth has one moon.', isTrue: true },
      ],
    });
    expect(errorOf(validateContent(explained('x'.repeat(301))))).toEqual({
      field: 'items.1.explanation',
      code: 'too_long',
    });
    expect(errorOf(validateContent(explained('TODO explain')))).toEqual({
      field: 'items.1.explanation',
      code: 'not_allowed',
    });
  });
});
