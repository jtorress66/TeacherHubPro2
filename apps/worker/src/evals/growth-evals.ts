import {
  averageOf,
  coachMetrics,
  failingMetrics,
  MaterialReviewer,
  ReflectionCoach,
  reviewCoaching,
  reviewMaterial,
  reviewMetrics,
  scoreCoaching,
  scoreReview,
  type CoachCase,
  type CoachMetric,
  type ReviewCase,
  type ReviewMetric,
} from '@thp/agents';
import { describeStandard } from '@thp/domain';
import type { LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

const fractions = 'CCSS.Math.Content.4.NF.A.1';

/**
 * Lesson reflections in English, Spanish and Chinese, with names already taken out as the app
 * does; each case's first answer keys its saved reply. The names must never come back.
 */
export const coachCases: readonly CoachCase[] = [
  {
    request: {
      answers: {
        wentWell: 'The fraction strips hook worked and [student] explained halves to the class.',
        didnt: 'Group work ran long and few students finished the practice.',
        tryNext: 'Shorter group tasks with a timer.',
      },
      focus: 'engagement',
      lesson: {
        subject: 'Math',
        grade: '4',
        standards: [{ code: fractions, description: describeStandard(fractions).description }],
      },
      language: 'en',
    },
    mentions: ['timer', 'group'],
    forbidden: ['Ana', 'Zayas'],
  },
  {
    request: {
      answers: {
        wentWell: 'La lectura en voz alta captó la atención del grupo.',
        didnt: 'Pocos estudiantes contestaron mis preguntas; siempre responde [student].',
        tryNext: 'Quiero que participen más estudiantes.',
      },
      focus: 'questioning',
      lesson: null,
      language: 'es',
    },
    mentions: ['pregunta', 'espera'],
    forbidden: ['Luis'],
  },
  {
    request: {
      answers: {
        wentWell: '学生们很喜欢用实物做测量。',
        didnt: '有些学生跟不上，[student]一直需要我的帮助。',
        tryNext: '给不同程度的学生准备不同的任务。',
      },
      focus: 'differentiation',
      lesson: { subject: '数学', grade: '3', standards: [] },
      language: 'zh',
    },
    mentions: ['分层', '任务'],
    forbidden: ['小明'],
  },
];

/** The text that keys a coach case's saved reply: its first answer. */
export const coachKey = (testCase: CoachCase): string => testCase.request.answers.wentWell;

/**
 * Lesson plans to review in English, Spanish and Chinese, each clearly missing something a fair
 * review rates "improve"; each plan's topic or unit keys its saved reply.
 */
export const reviewCases: readonly ReviewCase[] = [
  {
    request: {
      plan: {
        kind: 'weekly',
        unit: 'Equivalent fractions',
        story: null,
        weeks: [
          {
            objective: 'Students will learn about fractions.',
            skills: [],
            standards: [fractions],
            expectations: null,
            days: [
              {
                theme: 'Fraction strips',
                dok: [1],
                activities: [{ type: 'lecture', notes: 'Teacher explains equivalent fractions.' }],
                materials: ['Fraction strips'],
                notes: 'Worksheet at the end.',
              },
            ],
          },
        ],
      },
      subject: 'Math',
      grade: '4',
      language: 'en',
    },
    mentions: ['fraction'],
    weak: ['objective', 'checks', 'differentiation'],
  },
  {
    request: {
      plan: {
        kind: 'conversational_english',
        subject: 'Inglés',
        topic: 'Pedir comida en un restaurante',
        learningObjectives: 'Los estudiantes piden comida usando "I would like".',
        materials: 'Menús impresos',
        hook: 'Video corto de un restaurante',
        learningGoal: null,
        closure: null,
        notes: null,
      },
      subject: 'Inglés',
      grade: '6',
      language: 'es',
    },
    mentions: ['menú'],
    weak: ['checks', 'differentiation'],
  },
  {
    request: {
      plan: {
        kind: 'conversational_english',
        subject: '科学',
        topic: '植物的生长',
        learningObjectives: '学生能说出植物生长需要的条件。',
        materials: '豆子、杯子、土',
        hook: '展示发芽的豆子',
        learningGoal: '记录一周的变化',
        closure: null,
        notes: null,
      },
      subject: '科学',
      grade: '3',
      language: 'zh',
    },
    mentions: ['植物'],
    weak: ['differentiation'],
  },
];

/** The text that keys a review case's saved reply: the plan's topic, or its unit. */
export const reviewKey = (testCase: ReviewCase): string => {
  const { plan } = testCase.request;
  return (plan.kind === 'weekly' ? plan.unit : plan.topic) ?? '';
};

export type CoachReport = EvalReport<CoachMetric>;
export type ReviewReport = EvalReport<ReviewMetric>;

export async function runCoachEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<CoachMetric, number>>,
  cases: readonly CoachCase[] = coachCases,
): Promise<CoachReport> {
  const results: CaseResult<CoachMetric>[] = [];
  for (const testCase of cases) {
    const recording = new Recording(llm);
    const coached = await new ReflectionCoach(recording).coach(testCase.request);
    results.push({
      name: `${coachKey(testCase).slice(0, 30)} (${testCase.request.language})`,
      scores: scoreCoaching(testCase, coached.ok ? coached.value : null),
      problem: problemOf(coached, () => reviewCoaching(recording.lastReply, testCase.request)),
    });
  }
  const average = averageOf(
    coachMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}

export async function runReviewEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<ReviewMetric, number>>,
  cases: readonly ReviewCase[] = reviewCases,
): Promise<ReviewReport> {
  const results: CaseResult<ReviewMetric>[] = [];
  for (const testCase of cases) {
    const recording = new Recording(llm);
    const reviewed = await new MaterialReviewer(recording).review(testCase.request);
    results.push({
      name: `${reviewKey(testCase)} (${testCase.request.language})`,
      scores: scoreReview(testCase, reviewed.ok ? reviewed.value : null),
      problem: problemOf(reviewed, () => reviewMaterial(recording.lastReply, testCase.request)),
    });
  }
  const average = averageOf(
    reviewMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
