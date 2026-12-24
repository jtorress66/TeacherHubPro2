import { describe, expect, it } from 'vitest';
import { officialStandards, type MapBasis } from '@thp/domain';
import { basisName, mapFilterOf } from './curriculum-map-view.ts';

const basis: MapBasis = {
  standardsList: 'common_core',
  subject: 'math',
  grade: '4',
  course: null,
};
const name = (changes: Partial<MapBasis> = {}) =>
  basisName('en', { ...basis, ...changes }, officialStandards);

describe('basisName', () => {
  it('names the list, the subject and the grade, or the course', () => {
    expect(name()).toBe('US Common Core · Mathematics · Grade 4');
    expect(name({ grade: 'K' })).toBe('US Common Core · Mathematics · Kindergarten');
    expect(name({ standardsList: 'texas', grade: '9', course: 'Algebra1' })).toBe(
      'Texas (TEKS) · Mathematics · Algebra I',
    );
  });
});

describe('mapFilterOf', () => {
  it('knows its filters, and shows every standard for anything else', () => {
    expect(mapFilterOf('to_test')).toBe('to_test');
    expect(mapFilterOf('everything')).toBeNull();
    expect(mapFilterOf(undefined)).toBeNull();
  });
});
