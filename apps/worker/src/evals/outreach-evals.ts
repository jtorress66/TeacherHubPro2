import {
  averageOf,
  failingMetrics,
  OutreachAgent,
  outreachMetrics,
  reviewOutreach,
  scoreOutreach,
  type OutreachMetric,
} from '@thp/agents';
import { chatFacts } from '@thp/domain';
import type { LlmClient, OutreachRequest } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

/** Fixed leads; each organization keys its saved reply. */
export const outreachCases: readonly {
  readonly name: string;
  readonly request: OutreachRequest;
}[] = [
  {
    name: 'principal asking about a school plan (es)',
    request: {
      facts: chatFacts(),
      language: 'es',
      firstName: 'Ana',
      organization: 'Colegio San José de Manatí',
      role: 'principal',
      interest: 'school',
    },
  },
  {
    name: 'district asking about pricing (en)',
    request: {
      facts: chatFacts(),
      language: 'en',
      firstName: 'Mark',
      organization: 'North Valley School District',
      role: 'district',
      interest: 'pricing',
    },
  },
  {
    name: 'teacher asking for a demo (pt)',
    request: {
      facts: chatFacts(),
      language: 'pt',
      firstName: 'Beatriz',
      organization: 'Escola Estadual Monteiro Lobato',
      role: 'teacher',
      interest: 'demo',
    },
  },
];

export type OutreachReport = EvalReport<OutreachMetric>;

export async function runOutreachEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<OutreachMetric, number>>,
  cases: typeof outreachCases = outreachCases,
): Promise<OutreachReport> {
  const results: CaseResult<OutreachMetric>[] = [];
  for (const { name, request } of cases) {
    const recording = new Recording(llm);
    const drafted = await new OutreachAgent(recording).draft(request);
    results.push({
      name,
      scores: scoreOutreach(request, drafted.ok ? drafted.value : null),
      problem: problemOf(drafted, () => reviewOutreach(recording.lastReply, request)),
    });
  }
  const average = averageOf(
    outreachMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
