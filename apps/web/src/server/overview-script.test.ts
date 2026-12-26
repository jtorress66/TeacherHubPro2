import { describe, expect, it } from 'vitest';
import { trialDays } from '@thp/domain';
import { createTranslator, locales } from '@thp/i18n';
import { overviewScript } from './overview-script.ts';

describe('the overview video’s script', () => {
  it('tells the story from Sunday night to the trial, in the page’s language', () => {
    for (const locale of locales) {
      const t = createTranslator(locale);
      const script = overviewScript(locale);
      expect(script.lines[0]).toEqual({
        title: t('demo.story.nightShow'),
        text: t('demo.story.nightSay'),
      });
      expect(script.closing).toContain(String(trialDays));
    }
  });
});
