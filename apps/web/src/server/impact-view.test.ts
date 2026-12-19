import { describe, expect, it } from 'vitest';
import { impactErrorKey, impactQuery, impactShareUrl } from './impact-view.ts';

describe('the report a school is choosing', () => {
  it('reads the title, period and classes from the preview link', () => {
    expect(
      impactQuery({ title: 'Fall', from: '2026-08-17', to: '2026-12-18', classIds: ['c1', 'c2'] }),
    ).toEqual({ title: 'Fall', from: '2026-08-17', to: '2026-12-18', classIds: ['c1', 'c2'] });
    expect(
      impactQuery({ title: 'Fall', from: '2026-08-17', to: '2026-12-18', classIds: 'c1' }),
    ).toMatchObject({ classIds: ['c1'] });
  });

  it('is nothing until the form was sent', () => {
    expect(impactQuery({})).toBeNull();
    expect(impactQuery({ done: 'published' })).toBeNull();
  });
});

describe('impact form messages', () => {
  it('says the period rules in their own words', () => {
    expect(impactErrorKey({ field: 'to', code: 'not_allowed' })).toBe('skills.impactErrorEnd');
    expect(impactErrorKey({ field: 'from', code: 'not_allowed' })).toBe('skills.impactErrorStart');
    expect(impactErrorKey({ field: 'to', code: 'too_short' })).toBe('skills.impactErrorLength');
    expect(impactErrorKey({ field: 'to', code: 'too_long' })).toBe('skills.impactErrorLength');
    expect(impactErrorKey({ field: 'to', code: 'invalid_order' })).toBeNull();
    expect(impactErrorKey({ code: 'forbidden' })).toBeNull();
  });
});

describe('a share link', () => {
  it('opens the report in the language it was made in', () => {
    expect(impactShareUrl('https://app.test', 'es', 'abc')).toBe('https://app.test/es/impact/abc');
  });
});
