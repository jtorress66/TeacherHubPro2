import { describe, expect, it } from 'vitest';
import { officialStandards, type MapBasis } from '@thp/domain';
import {
  basisName,
  mapFilterOf,
  monthNames,
  reviewHref,
  scheduleChoice,
  scheduleFrom,
  scheduleHref,
} from './curriculum-map-view.ts';
import { assistantStart } from './reteach-prefill.ts';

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

describe('monthNames', () => {
  it('names the months in the page’s language', () => {
    expect(monthNames('en')[1]).toBe('January');
    expect(monthNames('es')[12]).toBe('diciembre');
  });
});

describe('a link to one schedule', () => {
  it('carries the whole choice, course included, and reads it back', () => {
    const algebra = {
      standardsList: 'texas',
      subject: 'math',
      grade: '9',
      course: 'Algebra1',
    } as const;
    for (const choice of [basis, algebra]) {
      const url = new URL(scheduleHref('en', choice), 'https://x.test');
      expect(url.pathname).toBe('/en/app/school/curriculum-map/schedule');
      expect(scheduleChoice(Object.fromEntries(url.searchParams))).toEqual({
        ...choice,
        course: choice.course ?? '',
      });
    }
  });

  it('remembers the class it was opened from, and only a class', () => {
    const url = new URL(scheduleHref('en', basis, 'c-1'), 'https://x.test');
    const search = Object.fromEntries(url.searchParams);
    expect(scheduleFrom(search)).toBe('c-1');
    expect(scheduleFrom({})).toBeNull();
    expect(scheduleFrom({ from: '../../super-admin' })).toBeNull();
    expect(scheduleFrom({ from: '//evil.test' })).toBeNull();
  });

  it('is no choice without a subject and a grade', () => {
    expect(scheduleChoice({})).toBeNull();
    expect(scheduleChoice({ subject: 'math' })).toBeNull();
  });
});

describe('reviewHref', () => {
  it('opens the AI assistant on a review lesson, with codes only and values its form accepts', () => {
    const earlier = {
      code: 'CCSS.Math.Content.3.NF.A.1',
      source: 'common_core',
      description: 'Understand a fraction',
    } as const;
    const url = new URL(
      reviewHref('en', basis, 'CCSS.Math.Content.4.NF.A.1', earlier),
      'https://x.test',
    );
    expect(url.pathname).toBe('/en/app/assistant');
    const values = Object.fromEntries(url.searchParams);
    expect(values).toMatchObject({
      type: 'lesson_plan',
      subject: 'math',
      grade: '4',
      topic: 'CCSS.Math.Content.3.NF.A.1: Understand a fraction',
    });
    expect(values.instructions).toContain('CCSS.Math.Content.4.NF.A.1');
    expect(assistantStart(values)).toMatchObject(values);
  });
});
