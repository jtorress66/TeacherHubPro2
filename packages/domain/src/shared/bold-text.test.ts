import { describe, expect, it } from 'vitest';
import { boldParts, markBold, withoutBold } from './bold-text.ts';

describe('boldParts', () => {
  it('finds the key words between double asterisks', () => {
    expect(boldParts('Which **planet** is **closest to** the Sun?')).toEqual([
      { text: 'Which ', bold: false },
      { text: 'planet', bold: true },
      { text: ' is ', bold: false },
      { text: 'closest to', bold: true },
      { text: ' the Sun?', bold: false },
    ]);
  });

  it('leaves sums, powers, blanks and lone asterisks exactly as written', () => {
    for (const text of ['2*3*4 = ?', '2 ** 3 = ?', '2**3**2', 'A ___ is a star.', '**', 'x**']) {
      expect(boldParts(text)).toEqual([{ text, bold: false }]);
      expect(withoutBold(text)).toBe(text);
    }
  });

  it('has nothing to show for no text', () => {
    expect(boldParts('')).toEqual([]);
  });
});

describe('withoutBold', () => {
  it('keeps the words and drops the marks, for reading aloud and names', () => {
    expect(withoutBold('Which **planet**?')).toBe('Which planet?');
    expect(withoutBold('Name two **planet**s.')).toBe('Name two planets.');
  });
});

describe('markBold', () => {
  it('writes edited words back with the marks students’ pages read', () => {
    const text = 'Which **planet** is **closest to** the Sun?';
    expect(markBold(boldParts(text))).toBe(text);
  });

  it('joins bold pieces side by side and keeps spaces outside the marks', () => {
    expect(
      markBold([
        { text: 'The ', bold: false },
        { text: ' big', bold: true },
        { text: 'gest ', bold: true },
        { text: 'planet', bold: false },
      ]),
    ).toBe('The  **biggest** planet');
  });

  it('leaves out marks that a student would see as asterisks', () => {
    expect(
      markBold([
        { text: '3', bold: false },
        { text: 'cm', bold: true },
      ]),
    ).toBe('3cm');
    expect(markBold([{ text: '2*3', bold: true }])).toBe('2*3');
    expect(markBold([{ text: '  ', bold: true }])).toBe('  ');
  });
});
