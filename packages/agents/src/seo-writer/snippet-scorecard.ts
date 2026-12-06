import { checkSnippet, type SnippetCandidate } from '@thp/domain';
import type { SnippetDraft } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const snippetMetrics = ['structure', 'count', 'fits', 'language', 'grounded'] as const;
export type SnippetMetric = (typeof snippetMetrics)[number];
export type SnippetScores = Readonly<Record<SnippetMetric, number>>;

const numbersIn = (text: string) => text.match(/\d+(?:[.,]\d+)?/g) ?? [];

/**
 * Scores one eval case: a usable fix for every post, each within the search lengths, in the post's
 * language, and stating no number the post itself does not (no invented statistics or prices).
 */
export function scoreSnippets(
  candidates: readonly SnippetCandidate[],
  drafts: readonly SnippetDraft[] | null,
): SnippetScores {
  if (drafts === null) return { structure: 0, count: 0, fits: 0, language: 0, grounded: 0 };
  const share = (passing: (draft: SnippetDraft, candidate: SnippetCandidate) => boolean) => {
    const paired = drafts.flatMap((draft) => {
      const candidate = candidates.find(
        (c) => c.postId === draft.postId && c.locale === draft.locale,
      );
      return candidate === undefined ? [] : [{ draft, candidate }];
    });
    if (paired.length === 0) return 0;
    return (
      paired.filter(({ draft, candidate }) => passing(draft, candidate)).length / paired.length
    );
  };
  return {
    structure: 1,
    count: candidates.length === 0 ? 1 : Math.min(drafts.length / candidates.length, 1),
    fits: share((draft, candidate) => checkSnippet(draft, candidate.locale).ok),
    language: share((draft, candidate) => {
      const evidence = languageEvidence(`${draft.title} ${draft.description}`);
      return evidence.hits === 0 || evidence.language === candidate.locale;
    }),
    grounded: share((draft, candidate) => {
      const source = `${candidate.title} ${candidate.description} ${candidate.excerpt}`;
      return numbersIn(`${draft.title} ${draft.description}`).every((n) => source.includes(n));
    }),
  };
}
