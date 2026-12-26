import { describe, expect, it } from 'vitest';
import { accentParts, headlineHtml } from './text.ts';

describe('a headline on the stage', () => {
  it('puts its last two words in the accent colour', () => {
    expect(accentParts('Take attendance in seconds', 'en')).toEqual({
      lead: 'Take attendance',
      accent: 'in seconds',
    });
    expect(accentParts('What did my class misunderstand?', 'en')).toEqual({
      lead: 'What did my',
      accent: 'class misunderstand?',
    });
  });

  it('accents a short headline whole, and Chinese by its last word', () => {
    expect(accentParts('Homework games', 'en')).toEqual({ lead: '', accent: 'Homework games' });
    expect(accentParts('Build rubrics fast', 'en')).toEqual({
      lead: 'Build rubrics',
      accent: 'fast',
    });
    const zh = accentParts('几秒钟完成考勤', 'zh');
    expect(zh.lead + zh.accent).toBe('几秒钟完成考勤');
    expect(zh.accent.length).toBeGreaterThan(0);
    expect(zh.lead.length).toBeGreaterThan(0);
  });

  it('brings its words in one after another, the accent last, and escapes them', () => {
    const html = headlineHtml({ lead: '<b>Two words', accent: '"last" & done' }, 1);
    expect(html).not.toContain('<b>');
    expect(html).toContain('&quot;last&quot;');
    const delays = [...html.matchAll(/animation-delay:([\d.]+)s/gu)].map((m) => Number(m[1]));
    expect(delays).toEqual([1, 1.08, 1.16, 1.24, 1.32]);
  });
});
