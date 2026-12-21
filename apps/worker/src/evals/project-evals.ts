import {
  averageOf,
  failingMetrics,
  ProjectWriter,
  projectMetrics,
  reviewProject,
  scoreProject,
  type ProjectCase,
  type ProjectMetric,
} from '@thp/agents';
import { describeStandard, type Language } from '@thp/domain';
import type { LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

const project = (
  codes: readonly string[],
  language: Language,
  subject: string,
  grade: string,
  angle: string | null,
  days: number,
): ProjectCase['request'] => ({
  subject,
  grade,
  standards: codes.map((code) => ({ code, description: describeStandard(code).description })),
  angle,
  days,
  language,
  supports: [],
});

/**
 * Projects to draft in English, Spanish and Chinese (nothing about any student, as the app sends
 * them); each first standard code keys its saved reply.
 */
export const projectCases: readonly ProjectCase[] = [
  {
    request: project(
      ['CCSS.Math.Content.3.NF.A.1'],
      'en',
      'Math',
      '3',
      'our town after a hurricane',
      3,
    ),
    mentions: ['equal'],
    angleWords: ['hurricane'],
  },
  {
    request: project(
      ['CCSS.Math.Content.5.MD.C.5'],
      'es',
      'Matemáticas',
      '5',
      'un huerto escolar',
      4,
    ),
    mentions: ['volumen'],
    angleWords: ['huerto'],
  },
  {
    request: project(['CCSS.ELA-Literacy.W.4.1'], 'zh', '语文', '4', null, 3),
    mentions: ['理由'],
    angleWords: [],
  },
];

export type ProjectReport = EvalReport<ProjectMetric>;

/** The text that keys a case's saved reply: its first standard code. */
export const projectKey = (testCase: ProjectCase): string =>
  testCase.request.standards[0]?.code ?? '';

export async function runProjectEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<ProjectMetric, number>>,
  cases: readonly ProjectCase[] = projectCases,
): Promise<ProjectReport> {
  const results: CaseResult<ProjectMetric>[] = [];
  for (const testCase of cases) {
    const recording = new Recording(llm);
    const drafted = await new ProjectWriter(recording).write(testCase.request);
    results.push({
      name: `${projectKey(testCase)} (${testCase.request.language})`,
      scores: scoreProject(testCase, drafted.ok ? drafted.value : null),
      problem: problemOf(drafted, () => reviewProject(recording.lastReply, testCase.request)),
    });
  }
  const average = averageOf(
    projectMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
