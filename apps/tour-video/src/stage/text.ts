import type { Locale } from '@thp/i18n';

// Words on the videos' stage: split for their accent colour and drawn to arrive one by one.

export interface Headline {
  readonly lead: string;
  readonly accent: string;
}

const wordStarts = (text: string, locale: Locale): number[] =>
  [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(text)]
    .filter((part) => part.isWordLike === true)
    .map((part) => part.index);

/**
 * Splits a headline for its accent: the last two words (the last one of three; a headline of one
 * or two words is all accent). Chinese and other languages without spaces split by word.
 */
export function accentParts(title: string, locale: Locale): Headline {
  const starts = wordStarts(title, locale);
  const count = starts.length;
  const take = count <= 2 ? count : count === 3 ? 1 : 2;
  const cut = starts[count - take] ?? 0;
  return { lead: title.slice(0, cut).trim(), accent: title.slice(cut).trim() };
}

export const escape = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const px = (value: number): string => `${value.toFixed(1)}px`;
export const secs = (value: number): string => `${value.toFixed(2)}s`;

/** Words that swing up one after another, from `start` seconds. */
export const risingWords = (text: string, start: number, className = 'word'): string =>
  text
    .split(/\s+/u)
    .filter(Boolean)
    .map(
      (word, index) =>
        `<span class="${className}" style="animation-delay:${secs(start + index * 0.08)}">${escape(word)}</span>`,
    )
    .join(' ');

/** A headline: its lead rising word by word, then its accent. */
export function headlineHtml(headline: Headline, start: number): string {
  const leadWords = headline.lead.split(/\s+/u).filter(Boolean).length;
  const accent =
    headline.accent === ''
      ? ''
      : ` <span class="accent">${risingWords(headline.accent, start + leadWords * 0.08, 'word glow')}</span>`;
  return `${risingWords(headline.lead, start)}${accent}`;
}
