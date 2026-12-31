import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { locales } from '@thp/i18n';
import { legalSlugs } from './marketing-pages.ts';
import { leaderPriorities, schoolDocuments } from './school-leaders.ts';

describe('the school and district pages', () => {
  it('answers the seven priorities of school leaders, each with a real screen', () => {
    for (const locale of locales) {
      const priorities = leaderPriorities(locale);
      expect(priorities.map(({ id }) => id)).toEqual([
        'consistency',
        'alignment',
        'progress',
        'productivity',
        'evidence',
        'return',
        'privacy',
      ]);
      for (const { src } of priorities) {
        expect(existsSync(`apps/web/public${src}`), src).toBe(true);
      }
    }
  });

  it('lists every document a school asks for, at an address that exists', () => {
    for (const { href, pdf } of schoolDocuments('es')) {
      if (pdf) expect(existsSync(`apps/web/public${href}`), href).toBe(true);
      else {
        const path = href.replace('/es/', '');
        expect(['accessibility-report', ...legalSlugs], href).toContain(path);
      }
    }
  });
});
