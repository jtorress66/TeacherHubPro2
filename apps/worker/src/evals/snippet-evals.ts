import {
  averageOf,
  failingMetrics,
  snippetInventedNumbers,
  reviewSnippets,
  scoreSnippets,
  SnippetAgent,
  snippetMetrics,
  type SnippetMetric,
} from '@thp/agents';
import { chatFacts, type BlogPostId, type SnippetCandidate } from '@thp/domain';
import type { LlmClient, SnippetDraft } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

const post = (
  id: string,
  locale: SnippetCandidate['locale'],
  fields: Pick<SnippetCandidate, 'title' | 'description' | 'excerpt' | 'reasons'> &
    Partial<Pick<SnippetCandidate, 'search'>>,
): SnippetCandidate => ({
  postId: id as BlogPostId,
  locale,
  path: `/${locale}/blog/${id}`,
  search: null,
  ...fields,
});

/**
 * One run of the SEO agent per case, each with posts flagged the ways the site audit and Google
 * flag them. A case's first post id keys its saved reply.
 */
export const snippetCases: readonly {
  readonly name: string;
  readonly posts: SnippetCandidate[];
}[] = [
  {
    name: 'short title, few clicks (en)',
    posts: [
      post('seo-eval-en-exit-tickets', 'en', {
        title: 'Exit tickets',
        description:
          'Quick ways to check what students learned before they leave, with ready-to-use prompts.',
        excerpt:
          'An exit ticket is a short question students answer in the last three minutes of class. Read them in a stack, sort them into got it, almost and not yet, and you know where tomorrow starts.',
        reasons: ['title_short'],
      }),
      post('seo-eval-en-parent-email', 'en', {
        title: 'Writing a weekly email to parents that families actually read',
        description:
          'A simple weekly email: what we learned, what is coming next, and one way to help at home.',
        excerpt:
          'Keep it to three short parts: what the class learned this week, what comes next week, and one thing families can do at home in five minutes.',
        reasons: ['low_clicks'],
        search: { impressions: 420, clicks: 3, position: 8.2 },
      }),
    ],
  },
  {
    name: 'short title and description (es)',
    posts: [
      post('seo-eval-es-rubricas', 'es', {
        title: 'Rúbricas',
        description: 'Cómo hacer rúbricas.',
        excerpt:
          'Una rúbrica clara dice a los estudiantes qué se espera antes de empezar. Use cuatro niveles, describa cada uno con verbos que se puedan observar y compártala el primer día del proyecto.',
        reasons: ['title_short', 'description_short'],
      }),
    ],
  },
  {
    name: 'long title, missing description (pt)',
    posts: [
      post('seo-eval-pt-chamada', 'pt', {
        title:
          'Como fazer a chamada da turma de forma rápida e organizada todos os dias sem perder tempo de aula',
        description: '',
        excerpt:
          'Faça a chamada nos primeiros dois minutos, enquanto os alunos fazem uma atividade de aquecimento. Marque atrasos à parte, para que contem como presença no relatório.',
        reasons: ['title_long', 'description_missing'],
      }),
    ],
  },
  {
    name: 'long title (zh)',
    posts: [
      post('seo-eval-zh-fenshu', 'zh', {
        title: '用游戏和日常生活中的例子让三年级学生真正理解分数的意义和比较方法',
        description: '用披萨、尺子和游戏帮助学生理解分数，并学会比较大小。',
        excerpt:
          '先用披萨和巧克力条让学生看到“一半”和“四分之一”，再用尺子比较分数的大小。最后用一个小游戏复习。',
        reasons: ['title_long'],
      }),
    ],
  },
];

export type SnippetReport = EvalReport<SnippetMetric>;

/** The fixes that state numbers their post does not, quoted, so a failed run shows what was said. */
function inventedIn(posts: readonly SnippetCandidate[], drafts: readonly SnippetDraft[]) {
  const found = drafts.flatMap((draft) => {
    const post = posts.find((p) => p.postId === draft.postId && p.locale === draft.locale);
    const numbers = post === undefined ? [] : snippetInventedNumbers(post, draft);
    return numbers.length === 0
      ? []
      : [
          `numbers not in the post (${numbers.join(', ')}): "${draft.title}" / "${draft.description}"`,
        ];
  });
  return found.length === 0 ? null : found.join('; ');
}

export async function runSnippetEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<SnippetMetric, number>>,
  cases: typeof snippetCases = snippetCases,
): Promise<SnippetReport> {
  const facts = chatFacts();
  const results: CaseResult<SnippetMetric>[] = [];
  for (const { name, posts } of cases) {
    const recording = new Recording(llm);
    const drafts = await new SnippetAgent(recording).write({ candidates: posts, facts });
    results.push({
      name,
      scores: scoreSnippets(posts, drafts.ok ? drafts.value : null),
      problem:
        problemOf(drafts, () => reviewSnippets(recording.lastReply, posts, facts)) ??
        (drafts.ok ? inventedIn(posts, drafts.value) : null),
    });
  }
  const average = averageOf(
    snippetMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
