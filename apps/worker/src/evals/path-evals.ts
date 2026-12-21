import {
  averageOf,
  failingMetrics,
  pathMetrics,
  PathWriter,
  reviewPath,
  scorePath,
  type PathMetric,
} from '@thp/agents';
import { createPathRequest, findStandard, type PathRequestInput } from '@thp/domain';
import type { LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

/** Six languages, levels 1 to 4, with and without objectives to review; each topic keys its saved reply. */
/** A case's saved reply is found by its topic or, for a skill path, its first standard's code. */
export const pathCaseKey = (input: PathRequestInput): string =>
  input.topic ?? input.standards?.[0]?.code ?? '';

const descriptionOf = (code: string): string | null => findStandard(code)?.description ?? null;

/** Skill paths (2.0 step 2.7): reteach, practice and stretch, from official standards. */
const skillCase = (
  input: Omit<PathRequestInput, 'standards' | 'topic'>,
  codes: readonly string[],
): PathRequestInput => ({
  ...input,
  topic: null,
  lessonCount: 4,
  standards: codes.map((code) => ({ code, description: descriptionOf(code) })),
});

export const pathCases: readonly PathRequestInput[] = [
  {
    subject: 'math',
    grade: '4',
    language: 'en',
    level: 3,
    lessonCount: 3,
    topic: 'Comparing fractions',
    review: ['Compare fractions with unlike denominators'],
  },
  {
    subject: 'science',
    grade: '5',
    language: 'es',
    level: 2,
    lessonCount: 3,
    topic: 'El ciclo del agua',
  },
  {
    subject: 'science',
    grade: '3',
    language: 'fr',
    level: 3,
    lessonCount: 3,
    topic: "Les états de l'eau",
  },
  {
    subject: 'math',
    grade: '2',
    language: 'pt',
    level: 1,
    lessonCount: 3,
    topic: 'Adição com reagrupamento',
    review: ['Somar dezenas'],
  },
  {
    subject: 'science',
    grade: '6',
    language: 'de',
    level: 4,
    lessonCount: 3,
    topic: 'Die Zelle',
    mastered: ['Was ist eine Zelle'],
  },
  { subject: 'math', grade: '3', language: 'zh', level: 3, lessonCount: 3, topic: '乘法的意义' },
  // Learning differences, part 3A: each student's own support areas built into the path.
  {
    subject: 'math',
    grade: '3',
    language: 'en',
    level: 3,
    lessonCount: 3,
    topic: 'Rounding to the nearest ten',
    supports: ['reading', 'attention'],
  },
  {
    subject: 'math',
    grade: '4',
    language: 'es',
    level: 2,
    lessonCount: 3,
    topic: 'Las fracciones equivalentes',
    supports: ['math', 'memory'],
  },
  skillCase({ subject: 'math', grade: '4', language: 'es', level: 2, focus: 'reteach' }, [
    'CCSS.Math.Content.4.NF.A.1',
    'CCSS.Math.Content.4.NF.A.2',
  ]),
  skillCase({ subject: 'math', grade: '3', language: 'en', level: 3, focus: 'practice' }, [
    'CCSS.Math.Content.3.OA.C.7',
  ]),
  skillCase({ subject: 'math', grade: '5', language: 'fr', level: 4, focus: 'stretch' }, [
    'CCSS.Math.Content.5.NF.B.4',
  ]),
];

export type PathReport = EvalReport<PathMetric>;

export async function runPathEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<PathMetric, number>>,
  cases: typeof pathCases = pathCases,
): Promise<PathReport> {
  const results: CaseResult<PathMetric>[] = [];
  for (const input of cases) {
    const request = createPathRequest(input);
    if (!request.ok) throw new Error(`Invalid eval case ${pathCaseKey(input)}`);
    const recording = new Recording(llm);
    const draft = await new PathWriter(recording).write(request.value);
    results.push({
      name: `${input.subject} (${input.language})`,
      scores: scorePath(request.value, draft.ok ? draft.value : null),
      problem: problemOf(draft, () => reviewPath(request.value, recording.lastReply)),
    });
  }
  const average = averageOf(
    pathMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
