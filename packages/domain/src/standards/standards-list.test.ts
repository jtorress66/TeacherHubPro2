import { describe, expect, it } from 'vitest';
import { assistantSubjects } from '../assistant/content-request.ts';
import { gradeLevels } from './common-core.ts';
import { commonCoreRows } from './common-core-codes.ts';
import { puertoRicoRows } from './puerto-rico-codes.ts';
import {
  citedCodes,
  placeCodes,
  removeUnknownCodes,
  officialStandards,
  standardsLists,
} from './standards-list.ts';
import { defaultStandardsList, isStandardsListId, officialListIds } from './standards-list-ids.ts';

const everyChoice = assistantSubjects.flatMap((subject) =>
  gradeLevels.map((grade) => [subject, grade] as const),
);

/** What every standards list must do; a new list is tested by being registered. */
describe.each(officialListIds)('the %s list', (id) => {
  const list = standardsLists[id];

  it('has codes for some subject, each with a description', () => {
    const codes = everyChoice.flatMap(([subject, grade]) => list.codesFor(subject, grade));
    expect(codes.length).toBeGreaterThan(100);
    expect(codes.every((c) => c.code !== '' && c.description !== '')).toBe(true);
  });

  it('finds every code it lists, and no invented one', () => {
    for (const [subject, grade] of everyChoice) {
      for (const standard of list.codesFor(subject, grade)) {
        expect(list.find(standard.code)).toEqual(standard);
      }
    }
    expect(list.find('9.ZZ.99.99')).toBeNull();
    expect(list.find('')).toBeNull();
  });

  it('lists no code twice for a subject and grade', () => {
    for (const [subject, grade] of everyChoice) {
      const codes = list.codesFor(subject, grade).map((c) => c.code);
      expect(new Set(codes).size).toBe(codes.length);
    }
  });

  it('has nothing for a subject its documents do not cover', () => {
    expect(list.codesFor('art', '4')).toEqual([]);
  });

  it('keeps every code it lists in AI text', () => {
    for (const [subject, grade] of everyChoice) {
      const codes = list.codesFor(subject, grade).map((c) => c.code);
      const text = codes.join(', ');
      expect(removeUnknownCodes(text, id)).toBe(text);
      expect(citedCodes(id, text)).toEqual(codes.filter((code) => citedCodes(id, code).length > 0));
    }
  });
});

describe('the Common Core list', () => {
  const list = standardsLists.common_core;

  it('recognises every official code in text', () => {
    for (const [code] of commonCoreRows)
      expect(citedCodes('common_core', `Standard: ${code}.`)).toEqual([code]);
  });

  it('has no Spanish codes', () => {
    expect(list.codesFor('spanish', '4')).toEqual([]);
  });
});

describe('the Puerto Rico list', () => {
  const list = standardsLists.puerto_rico;

  it('gives English language arts and English as a second language the English program’s codes', () => {
    const ela = list.codesFor('ela', '7').map((c) => c.code);
    expect(ela).toContain('7.R.1.1');
    expect(list.codesFor('english_language', '7').map((c) => c.code)).toEqual(ela);
  });

  it('has the Spanish program, and codes for elementary science', () => {
    expect(list.codesFor('spanish', '3').length).toBeGreaterThan(20);
    expect(list.codesFor('science', '3').length).toBeGreaterThan(20);
  });

  it('gives middle and high school science its school level’s codes', () => {
    expect(list.codesFor('science', '7').length).toBeGreaterThan(50);
    expect(list.codesFor('science', '7')).toEqual(list.codesFor('science', '8'));
    expect(list.codesFor('science', '10').length).toBeGreaterThan(100);
    expect(list.codesFor('science', '10')).not.toEqual(list.codesFor('science', '8'));
  });

  it('recognises every official code of three parts or more in text', () => {
    for (const [code] of puertoRicoRows) {
      if (code.split('.').length < 3) continue;
      expect(citedCodes('puerto_rico', `(${code}).`)).toEqual([code]);
    }
  });
});

describe('removeUnknownCodes', () => {
  it('removes invented codes of the chosen list and keeps the official ones', () => {
    expect(removeUnknownCodes('Standards: 7.R.1.1 and 7.R.96.1.', 'puerto_rico')).toBe(
      'Standards: 7.R.1.1 and .',
    );
  });

  it('removes invented Common Core codes whichever list was chosen', () => {
    expect(removeUnknownCodes('CCSS.Made.Up.1 7.R.1.1', 'puerto_rico')).toBe(' 7.R.1.1');
  });

  it('leaves text that only looks a little like a code', () => {
    const text = 'Read 3.5 pages, e.g. at 9.30 a.m. in the U.S.A. (see www.site.org)';
    expect(removeUnknownCodes(text, 'puerto_rico')).toBe(text);
  });
});

describe('officialStandards.find', () => {
  it('says which list a code comes from', () => {
    expect(officialStandards.find('CCSS.Math.Content.4.NF.A.1')?.list).toBe('common_core');
    expect(officialStandards.find('7.R.1.1')?.list).toBe('puerto_rico');
    expect(officialStandards.find('MY.CODE')).toBeNull();
  });
});

describe('placeCodes', () => {
  it('puts Puerto Rico codes in their plan category and Common Core in its own box', () => {
    expect(
      placeCodes(['CCSS.Math.Content.4.NF.A.1', '7.R.1.1', '7.W.6', '4.N.1.1', '7.R.1.1a']),
    ).toEqual({
      standards: ['CCSS.Math.Content.4.NF.A.1'],
      domainStandards: { reading: ['7.R.1.1', '7.R.1.1a'], writing: ['7.W.6'], other: ['4.N.1.1'] },
    });
  });
});

describe('isStandardsListId', () => {
  it('knows the registered lists; Common Core is the default', () => {
    expect(isStandardsListId('puerto_rico')).toBe(true);
    expect(isStandardsListId('typed')).toBe(false);
    expect(defaultStandardsList).toBe('common_core');
  });
});
