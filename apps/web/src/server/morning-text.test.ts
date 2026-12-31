import { describe, expect, it } from 'vitest';
import { catalogs, createTranslator, locales } from '@thp/i18n';
import { featurePage } from './feature-pages.ts';
import { morningText } from './morning-text.ts';

describe('the Command Center page’s morning demonstration', () => {
  it('opens the page with where the teacher’s attention is needed', () => {
    const { headline } = featurePage('command-center');
    expect(headline).toBe('morning.headline');
    expect(createTranslator('en')('morning.headline')).toBe(
      'Start every school day knowing exactly where your attention is needed.',
    );
    expect(featurePage('gradebook').headline).toBeUndefined();
  });

  it('walks through the day in six steps, with the app’s own labels, in every language', () => {
    for (const locale of locales) {
      const text = morningText(locale);
      const { commandCenter, student360 } = catalogs[locale];
      expect(
        text.steps.map(({ id }) => id),
        locale,
      ).toEqual(['today', 'grade', 'help', 'student', 'ahead', 'bell']);
      expect(text.today).toBe(commandCenter.today);
      expect(text.notes).toBe(student360.notes);
      expect(JSON.stringify(text), locale).not.toMatch(/\{\w+\}/u);
    }
  });

  it('names each next step on its button', () => {
    const { steps, next } = morningText('en');
    expect(steps[0]?.title).toBe('See your day');
    expect(next).toEqual([
      'Next: Check what to grade',
      'Next: Notice who may need help',
      'Next: Open Student 360',
      'Next: Look ahead',
      'Next: Take attendance at the bell',
    ]);
  });
});
