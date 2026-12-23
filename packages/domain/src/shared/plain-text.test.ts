import { describe, expect, it } from 'vitest';
import { plainText } from './plain-text.ts';

describe('plainText', () => {
  it('drops bold, italic, code and heading marks, and keeps the words', () => {
    expect(plainText('**Success criteria (student-friendly):**')).toBe(
      'Success criteria (student-friendly):',
    );
    expect(plainText('## Hook\nUse *el cuento* and `retell` with __care__.')).toBe(
      'Hook\nUse el cuento and retell with care.',
    );
    expect(plainText('**Unclosed bold')).toBe('Unclosed bold');
  });

  it('keeps lists, with one kind of bullet', () => {
    expect(plainText('* one\n+ two\n• three\n- four\n  * five\n1. six')).toBe(
      '- one\n- two\n- three\n- four\n  - five\n1. six',
    );
  });

  it('writes a table as one line per row', () => {
    expect(plainText('| Step | Minutes |\n|---|:---:|\n| **Hook** | 10 |\n| Practice | |')).toBe(
      'Step · Minutes\nHook · 10\nPractice',
    );
  });

  it('keeps blanks to fill in, sums, and symbols that are not formatting', () => {
    expect(plainText('I learned ___ and ______.')).toBe('I learned ___ and ______.');
    expect(plainText('Name:\n______ ______\n___')).toBe('Name:\n______ ______\n___');
    expect(plainText('3 * 4 * 5 = 60; 2*3*4 = 24')).toBe('3 * 4 * 5 = 60; 2*3*4 = 24');
    expect(plainText('file_name_one, #1 and a | b')).toBe('file_name_one, #1 and a | b');
    expect(plainText('Fill in \\_\\_\\_')).toBe('Fill in ___');
  });

  it('drops rules and fences, and never leaves more than one empty line', () => {
    expect(plainText('One\n\n---\n\n```\ntwo\n```\n\n\n> three')).toBe('One\n\ntwo\n\nthree');
  });
});
