import { describe, expect, it } from 'vitest';
import { hasErrorIn } from './form-errors.ts';

describe('hasErrorIn', () => {
  it('finds a mistake in one of the fields, or in a part of one', () => {
    expect(hasErrorIn({ count: 'Too many' }, ['count'])).toBe(true);
    expect(hasErrorIn({ 'w0.skills': 'Too long' }, ['w0.skills', 'unit'])).toBe(true);
  });

  it('ignores mistakes elsewhere, empty messages and forms without mistakes', () => {
    expect(hasErrorIn({ topic: 'Required' }, ['count'])).toBe(false);
    expect(hasErrorIn({ count: undefined }, ['count'])).toBe(false);
    expect(hasErrorIn(undefined, ['count'])).toBe(false);
  });
});
