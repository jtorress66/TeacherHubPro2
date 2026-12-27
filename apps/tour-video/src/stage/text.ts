import type { Locale } from '@thp/i18n';

// Words on the videos' stage: split for their accent colour and drawn to arrive one by one.

export interface Headline {
  readonly lead: string;
  readonly accent: string;
}

const wordStarts = (text: string, locale: Locale): number[] =>
  [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(text)]
    .filter((part) => part.isWordLike === true)
    .map((part) => part.index)
    // The second half of "KI-Assistenten" is no word of its own.
    .filter((index) => !/[\p{L}\p{N}]\p{Pd}$/u.test(text.slice(0, index)));

/**
 * Splits a headline for its accent: the last two words (the last one of three; a headline of one
 * or two words is all accent). Chinese has no spaces to split at: what follows its comma, or all.
 */
export function accentParts(title: string, locale: Locale): Headline {
  if (locale === 'zh') {
    const cut = title.lastIndexOf('，') + 1;
    return { lead: title.slice(0, cut), accent: title.slice(cut) };
  }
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

/** Splits at spaces, but keeps French marks ("vendredi ?") with the word before them. */
const wordsOf = (text: string): string[] =>
  text
    .replace(/\s+(?=[?!:;»])/gu, '\u00a0')
    .split(/[ \n]+/u)
    .filter(Boolean);

/** Words that swing up one after another, from `start` seconds. */
export const risingWords = (text: string, start: number, className = 'word'): string =>
  wordsOf(text)
    .map(
      (word, index) =>
        `<span class="${className}" style="animation-delay:${secs(start + index * 0.08)}">${escape(word)}</span>`,
    )
    .join(' ');

/** A headline: its lead rising word by word, then its accent. */
export function headlineHtml(headline: Headline, start: number): string {
  const leadWords = wordsOf(headline.lead).length;
  const accent =
    headline.accent === ''
      ? ''
      : `${headline.lead.endsWith('，') ? '' : ' '}<span class="accent">${risingWords(headline.accent, start + leadWords * 0.08, 'word glow')}</span>`;
  return `${risingWords(headline.lead, start)}${accent}`;
}
