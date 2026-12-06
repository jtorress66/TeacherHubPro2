import { checkSocialText, socialChannels, type SocialSource } from '@thp/domain';
import type { SocialDraft } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const socialMetrics = ['structure', 'count', 'fits', 'language', 'grounded'] as const;
export type SocialMetric = (typeof socialMetrics)[number];
export type SocialScores = Readonly<Record<SocialMetric, number>>;

const numbersIn = (value: string) => value.match(/\d+(?:[.,]\d+)?/gu) ?? [];

/**
 * Scores one eval case: both posts for every blog post, each fitting its network, in the post's
 * language, and stating no number the post does not.
 */
export function scoreSocialPosts(
  sources: readonly SocialSource[],
  drafts: readonly SocialDraft[] | null,
): SocialScores {
  if (drafts === null) return { structure: 0, count: 0, fits: 0, language: 0, grounded: 0 };
  const paired = drafts.flatMap((draft) => {
    const source = sources.find((s) => s.postId === draft.postId && s.locale === draft.locale);
    return source === undefined ? [] : [{ draft, source }];
  });
  const share = (passing: (draft: SocialDraft, source: SocialSource) => boolean) =>
    paired.length === 0
      ? 0
      : paired.filter(({ draft, source }) => passing(draft, source)).length / paired.length;
  const expected = sources.length * socialChannels.length;
  return {
    structure: 1,
    count: expected === 0 ? 1 : Math.min(paired.length / expected, 1),
    fits: share((draft) => checkSocialText(draft.channel, draft.text).ok),
    language: share((draft, source) => {
      const evidence = languageEvidence(draft.text);
      return evidence.hits === 0 || evidence.language === source.locale;
    }),
    grounded: share((draft, source) => {
      const stated = `${source.title} ${source.description} ${source.excerpt}`;
      return numbersIn(draft.text).every((n) => stated.includes(n));
    }),
  };
}
