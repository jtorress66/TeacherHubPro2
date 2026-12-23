import { createTranslator, locales } from '@thp/i18n';
import { describe, expect, it } from 'vitest';
import { draftLanguage } from './draft-language.ts';

describe('draftLanguage', () => {
  it('starts a language class on the language it teaches', () => {
    expect(draftLanguage({ kind: 'weekly', subject: 'spanish' }, 'en')).toBe('es');
    expect(draftLanguage({ kind: 'weekly', subject: 'ela' }, 'es')).toBe('en');
  });

  it('starts any other plan on the page’s language', () => {
    expect(draftLanguage({ kind: 'weekly', subject: 'math' }, 'fr')).toBe('fr');
    // A Conversational English plan has no subject and is written for the teacher.
    expect(draftLanguage({ kind: 'conversational_english', subject: 'spanish' }, 'pt')).toBe('pt');
  });
});

describe('the plan editor’s labels', () => {
  it.each(locales)('names the class, the grade and the standards grade apart (%s)', (locale) => {
    const t = createTranslator(locale);
    const labels = [t('planner.class'), t('planner.grade'), t('planner.listGrade')];
    expect(new Set(labels).size).toBe(labels.length);
  });
});
