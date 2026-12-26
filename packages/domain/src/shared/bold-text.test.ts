import { describe, expect, it } from 'vitest';
import { boldParts, withoutBold } from './bold-text.ts';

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
