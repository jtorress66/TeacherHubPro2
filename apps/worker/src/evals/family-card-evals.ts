import {
  averageOf,
  failingMetrics,
  familyCardMetrics,
  FamilyCardWriter,
  reviewFamilyCard,
  scoreFamilyCard,
  type FamilyCardCase,
  type FamilyCardMetric,
} from '@thp/agents';
import { describeStandard, type Language } from '@thp/domain';
import type { LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

const standard = (
  code: string,
  language: Language,
  subject: string,
  grade: string,
): FamilyCardCase['request'] => ({
  standard: { code, description: describeStandard(code).description },
  subject,
  grade,
  language,
});

/**
 * Standards to explain to families in English, Spanish and Chinese (nothing about any student,
 * as the app sends them); each code keys its saved reply.
 */
export const familyCardCases: readonly FamilyCardCase[] = [
  {
    request: standard('CCSS.Math.Content.4.NF.A.2', 'en', 'Math', '4'),
    mentions: ['fraction'],
  },
  {
    request: standard('CCSS.Math.Content.2.NBT.A.1', 'es', 'Matemáticas', '2'),
    mentions: ['decena'],
  },
  {
    request: standard('CCSS.ELA-Literacy.RL.3.2', 'zh', '语文', '3'),
    mentions: ['故事'],
  },
];

export type FamilyCardReport = EvalReport<FamilyCardMetric>;

/** The text that keys a case's saved reply: its standard code. */
export const familyCardKey = (testCase: FamilyCardCase): string => testCase.request.standard.code;

export async function runFamilyCardEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<FamilyCardMetric, number>>,
  cases: readonly FamilyCardCase[] = familyCardCases,
): Promise<FamilyCardReport> {
  const results: CaseResult<FamilyCardMetric>[] = [];
  for (const testCase of cases) {
    const recording = new Recording(llm);
    const card = await new FamilyCardWriter(recording).write(testCase.request);
    results.push({
      name: `${testCase.request.standard.code} (${testCase.request.language})`,
      scores: scoreFamilyCard(testCase, card.ok ? card.value : null),
      problem: problemOf(card, () => reviewFamilyCard(recording.lastReply, testCase.request)),
    });
  }
  const average = averageOf(
    familyCardMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
