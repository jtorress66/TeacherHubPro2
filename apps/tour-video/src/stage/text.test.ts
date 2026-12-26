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

  it('accents a short headline whole', () => {
    expect(accentParts('Homework games', 'en')).toEqual({ lead: '', accent: 'Homework games' });
    expect(accentParts('Build rubrics fast', 'en')).toEqual({
      lead: 'Build rubrics',
      accent: 'fast',
    });
  });

  it('never cuts a hyphenated word, as German has many', () => {
    expect(accentParts('Den KI-Assistenten fragen', 'de')).toEqual({
      lead: 'Den KI-Assistenten',
      accent: 'fragen',
    });
    expect(accentParts('Ein Live-Spiel starten', 'de')).toEqual({
      lead: 'Ein Live-Spiel',
      accent: 'starten',
    });
  });

  it('never cuts a Chinese phrase: it accents what follows the comma, or all of it', () => {
    expect(accentParts('一句话，整整一周', 'zh')).toEqual({ lead: '一句话，', accent: '整整一周' });
    expect(accentParts('几秒钟完成考勤', 'zh')).toEqual({ lead: '', accent: '几秒钟完成考勤' });
    expect(headlineHtml({ lead: '一句话，', accent: '整整一周' }, 0)).not.toContain('</span> ');
  });

  it('keeps French marks with the word before them', () => {
    const html = headlineHtml({ lead: 'Prêt', accent: 'pour vendredi ?' }, 0);
    expect(html).toContain('vendredi\u00a0?</span>');
  });

  it('brings its words in one after another, the accent last, and escapes them', () => {
    const html = headlineHtml({ lead: '<b>Two words', accent: '"last" & done' }, 1);
    expect(html).not.toContain('<b>');
    expect(html).toContain('&quot;last&quot;');
    const delays = [...html.matchAll(/animation-delay:([\d.]+)s/gu)].map((m) => Number(m[1]));
    expect(delays).toEqual([1, 1.08, 1.16, 1.24, 1.32]);
  });
});
