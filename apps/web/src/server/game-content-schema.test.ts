import { describe, expect, it } from 'vitest';
import { parseContentJson } from './game-content-schema.ts';

describe('parseContentJson', () => {
  it('reads the builder’s items for the game’s kind, including text with | or =', () => {
    const items = [{ prompt: 'Is 2 | 3 = 5?', options: ['Yes', 'No'], answer: 1 }];

    expect(parseContentJson('questions', JSON.stringify(items))).toEqual({
      kind: 'questions',
      items,
    });
    expect(parseContentJson('steps', '["Mix","Bake","Serve"]')).toEqual({
      kind: 'steps',
      items: ['Mix', 'Bake', 'Serve'],
    });
  });

  it('keeps a picture on the kinds that can show one', () => {
    const picture = { id: 'pic-1', alt: 'A map of Ponce' };
    const items = [{ statement: 'Ponce is in the south', isTrue: true, picture }];

    expect(parseContentJson('statements', JSON.stringify(items))).toEqual({
      kind: 'statements',
      items,
    });
    expect(
      parseContentJson('pairs', JSON.stringify([{ term: 'Sun', definition: 'Star', picture: {} }])),
    ).toBeNull();
  });

  it('keeps the standards a card is tagged with', () => {
    const items = [{ name: 'Birds', members: ['Owl', 'Hawk'], standards: ['5.L.1', ' 5.L.2'] }];
    expect(parseContentJson('groups', JSON.stringify(items))).toEqual({ kind: 'groups', items });
  });

  it('keeps a card’s explanation on questions, statements and sentences', () => {
    const items = [{ statement: 'The Sun is a star', isTrue: true, explanation: 'It shines.' }];
    expect(parseContentJson('statements', JSON.stringify(items))).toEqual({
      kind: 'statements',
      items,
    });
    const sentences = [{ text: 'The ___ shines.', answer: 'Sun', explanation: 'Our star.' }];
    expect(parseContentJson('sentences', JSON.stringify(sentences))?.items).toEqual(sentences);
  });

  it('refuses JSON of another shape, or that is not JSON at all', () => {
    expect(parseContentJson('questions', '[{"term":"Sun","definition":"Star"}]')).toBeNull();
    expect(parseContentJson('pairs', '{"kind":"pairs"}')).toBeNull();
    expect(parseContentJson('pairs', 'not json')).toBeNull();
    expect(parseContentJson('steps', JSON.stringify(Array(100).fill('x')))).toBeNull();
  });
});

describe('typed, slider and poll questions from the builder', () => {
  const items = [
    { type: 'typed', prompt: 'Capital?', accepted: ['Bogotá'], explanation: 'Since 1538.' },
    { type: 'slider', prompt: 'Year?', min: 1800, max: 1900, step: 1, answer: 1868, margin: 4 },
    { type: 'poll', prompt: 'Favourite?', options: ['Mars', 'Saturn'] },
    { prompt: 'Largest?', options: ['Mars', 'Jupiter'], answer: 1 },
  ];

  it('keeps each question’s type and its own fields', () => {
    expect(parseContentJson('questions', JSON.stringify(items))).toEqual({
      kind: 'questions',
      items,
    });
  });

  it('reads an emptied slider box (sent as null) as not a number, for the checks to report', () => {
    const emptied = [{ ...items[1], max: null }];
    const parsed = parseContentJson('questions', JSON.stringify(emptied));
    expect(parsed?.items[0]).toMatchObject({ type: 'slider', max: Number.NaN });
  });

  it('refuses an unknown type or a typed question without its answers', () => {
    expect(
      parseContentJson('questions', JSON.stringify([{ type: 'essay', prompt: 'P' }])),
    ).toBeNull();
    expect(
      parseContentJson('questions', JSON.stringify([{ type: 'typed', prompt: 'P' }])),
    ).toBeNull();
  });
});
