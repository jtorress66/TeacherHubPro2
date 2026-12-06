import {
  averageOf,
  failingMetrics,
  reviewSocialPosts,
  scoreSocialPosts,
  SocialAgent,
  socialMetrics,
  type SocialMetric,
} from '@thp/agents';
import { chatFacts, type BlogPostId, type SocialSource } from '@thp/domain';
import type { LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

const source = (
  id: string,
  locale: SocialSource['locale'],
  fields: Pick<SocialSource, 'title' | 'description' | 'excerpt'>,
): SocialSource => ({ postId: id as BlogPostId, locale, path: `/${locale}/blog/${id}`, ...fields });

/** One weekly run per case; a case's first blog post id keys its saved reply. */
export const socialCases: readonly { readonly name: string; readonly sources: SocialSource[] }[] = [
  {
    name: 'one article (en)',
    sources: [
      source('social-eval-en-exit-tickets', 'en', {
        title: 'Exit tickets: check what students learned before they leave',
        description:
          'Quick ways to check what students learned before they leave, with ready-to-use prompts.',
        excerpt:
          'An exit ticket is a short question students answer in the last three minutes of class. Read them in a stack, sort them into got it, almost and not yet, and you know where tomorrow starts.',
      }),
    ],
  },
  {
    name: 'one article in two languages (es, en)',
    sources: [
      source('social-eval-es-rubricas', 'es', {
        title: 'Cómo hacer una rúbrica clara con cuatro niveles',
        description:
          'Cree una rúbrica con cuatro niveles y verbos observables, y compártala el primer día del proyecto.',
        excerpt:
          'Una rúbrica clara dice a los estudiantes qué se espera antes de empezar. Use cuatro niveles, describa cada uno con verbos que se puedan observar y compártala el primer día del proyecto.',
      }),
      source('social-eval-es-rubricas', 'en', {
        title: 'How to write a clear rubric with four levels',
        description:
          'Build a rubric with four levels and observable verbs, and share it on the first day of the project.',
        excerpt:
          'A clear rubric tells students what is expected before they start. Use four levels, describe each one with verbs you can observe, and share it on the first day of the project.',
      }),
    ],
  },
];

export type SocialReport = EvalReport<SocialMetric>;

export async function runSocialEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<SocialMetric, number>>,
  cases: typeof socialCases = socialCases,
): Promise<SocialReport> {
  const facts = chatFacts();
  const results: CaseResult<SocialMetric>[] = [];
  for (const { name, sources } of cases) {
    const recording = new Recording(llm);
    const drafts = await new SocialAgent(recording).write({ sources, facts });
    results.push({
      name,
      scores: scoreSocialPosts(sources, drafts.ok ? drafts.value : null),
      problem: problemOf(drafts, () => reviewSocialPosts(recording.lastReply, sources, facts)),
    });
  }
  const average = averageOf(
    socialMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
