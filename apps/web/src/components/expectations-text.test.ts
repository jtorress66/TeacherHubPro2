import { describe, expect, it } from 'vitest';
import { withCodeTexts } from './expectations-text.ts';

const listen = 'Listen to and interact with peers.';
const react = 'React to or answer the 5W and 1H questions.';
const ask = 'Ask and answer detailed questions.';

describe('the expectations of the chosen codes', () => {
  it('writes what each chosen code says, one per line, in the codes’ order', () => {
    expect(withCodeTexts('', [], [listen, react])).toBe(`${listen}\n${react}`);
  });

  it('puts a code added between two others in its place', () => {
    expect(withCodeTexts(`${listen}\n${ask}`, [listen, ask], [listen, react, ask])).toBe(
      `${listen}\n${react}\n${ask}`,
    );
  });

  it('puts a code added before the others first', () => {
    expect(withCodeTexts(react, [react], [listen, react])).toBe(`${listen}\n${react}`);
  });

  it('takes away the text of a code no longer chosen', () => {
    expect(withCodeTexts(`${listen}\n${react}`, [listen, react], [react])).toBe(react);
    expect(withCodeTexts(listen, [listen], [])).toBe('');
  });

  it('keeps everything the teacher wrote or changed', () => {
    const mine = `Read every day.\n\n${listen}\nReact with one word.`;
    expect(withCodeTexts(mine, [listen, react], [ask])).toBe(
      `Read every day.\n\nReact with one word.\n${ask}`,
    );
  });

  it('does not bring back a text the teacher deleted', () => {
    expect(withCodeTexts(listen, [listen, react], [listen, react, ask])).toBe(`${listen}\n${ask}`);
  });

  it('writes a text once, even when two codes say the same or it is already there', () => {
    expect(withCodeTexts('', [], [listen, listen])).toBe(listen);
    expect(withCodeTexts(`${listen}\r\nMine`, [], [listen])).toBe(`${listen}\nMine`);
  });
});
