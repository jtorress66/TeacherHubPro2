import { describe, expect, it } from 'vitest';
import { startSampleSchool, type SchoolId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { sampleBar, superAdminSampleLabel } from './sample-school.ts';

const now = new Date('2026-11-29T15:00:00Z');
const sample = startSampleSchool({ schoolId: 'school-1' as SchoolId, now });
const hour = 60 * 60 * 1000;

describe('sampleBar', () => {
  it('says how long is left and how many AI tries, in the page language', () => {
    expect(sampleBar({ ...sample, aiTriesUsed: 1 }, new Date(now.getTime() + 1), 'en')).toEqual({
      ends: 'Ends in 24 h.',
      tries: '4 of 5 AI tries left.',
    });
    expect(sampleBar(sample, now, 'es').tries).toBe('Quedan 5 de 5 intentos de IA.');
  });

  it('says less than an hour in the last hour', () => {
    const t = createTranslator('en');
    expect(sampleBar(sample, new Date(now.getTime() + 23.5 * hour), 'en').ends).toBe(
      t('sampleSchool.barEndsSoon'),
    );
  });
});

describe('superAdminSampleLabel', () => {
  it('names the end time and the AI tries used', () => {
    expect(superAdminSampleLabel({ ...sample, aiTriesUsed: 2 }, 'en', 'UTC')).toBe(
      'Sample school · ends Nov 30, 2026, 3:00 PM · 2 of 5 AI tries used',
    );
  });
});
