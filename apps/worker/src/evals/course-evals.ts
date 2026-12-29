import {
  averageOf,
  CourseLessonWriter,
  courseLessonMetrics,
  CourseOutlineWriter,
  failingMetrics,
  outlineMetrics,
  reviewCourseLesson,
  reviewOutline,
  scoreCourseLesson,
  scoreOutline,
  type CourseLessonMetric,
  type OutlineMetric,
} from '@thp/agents';
import {
  createCourseRequest,
  describeStandard,
  officialStandards,
  type CourseRequestInput,
} from '@thp/domain';
import type { CourseLessonRequest, LlmClient } from '@thp/ports';
import { problemOf, Recording, type CaseResult, type EvalReport } from './eval-report.ts';

interface OutlineCase {
  readonly input: CourseRequestInput;
  readonly mentions: readonly string[];
  /** The list has codes for the subject and grade. */
  readonly listed: boolean;
}

/** Courses to outline; each title keys its saved reply. */
export const outlineCases: readonly OutlineCase[] = [
  {
    input: {
      title: 'Fractions all around us',
      subject: 'math',
      grade: '3',
      language: 'en',
      standardsList: 'common_core',
      units: 2,
      lessonsPerUnit: 2,
    },
    mentions: ['number line', 'equal'],
    listed: true,
  },
  {
    input: {
      title: 'El agua en nuestro planeta',
      subject: 'science',
      grade: '4',
      language: 'es',
      standardsList: 'common_core',
      units: 2,
      lessonsPerUnit: 2,
    },
    mentions: ['ciclo', 'agua'],
    listed: false,
  },
];

interface LessonCase {
  readonly request: CourseLessonRequest;
  readonly mentions: readonly string[];
}

/** Lessons to write; each title keys its saved reply. */
export const courseLessonCases: readonly LessonCase[] = [
  {
    request: {
      courseTitle: 'Fractions all around us',
      unitTitle: 'Fractions on a number line',
      subject: 'math',
      grade: '3',
      language: 'en',
      title: 'Placing fourths on a number line',
      objective: 'Place 1/4, 2/4 and 3/4 between 0 and 1',
      minutes: 30,
      standards: ['CCSS.Math.Content.3.NF.A.2'].map((code) => ({
        code,
        description: describeStandard(code).description,
      })),
      before: ['Equal parts of a whole'],
    },
    mentions: ['number line', 'fourth'],
  },
  {
    request: {
      courseTitle: 'El agua en nuestro planeta',
      unitTitle: 'El ciclo del agua',
      subject: 'science',
      grade: '4',
      language: 'es',
      title: 'El viaje de una gota',
      objective: 'Explicar los pasos del ciclo del agua',
      minutes: 30,
      standards: [],
      before: [],
    },
    mentions: ['evaporación', 'condensación'],
  },
];

const requestOf = (input: CourseRequestInput) => {
  const request = createCourseRequest(input, officialStandards);
  if (!request.ok) throw new Error(`Bad case: ${request.error.field}`);
  return { ...request.value, book: officialStandards };
};

export async function runOutlineEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<OutlineMetric, number>>,
): Promise<EvalReport<OutlineMetric>> {
  const results: CaseResult<OutlineMetric>[] = [];
  for (const { input, mentions, listed } of outlineCases) {
    const request = requestOf(input);
    const recording = new Recording(llm);
    const drafted = await new CourseOutlineWriter(recording).write(request);
    results.push({
      name: `${input.title} (${input.language})`,
      scores: scoreOutline(request, { mentions, listed }, drafted.ok ? drafted.value : null),
      problem: problemOf(drafted, () => reviewOutline(request, recording.lastReply)),
    });
  }
  const average = averageOf(
    outlineMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}

export async function runCourseLessonEvals(
  llm: LlmClient,
  thresholds: Readonly<Record<CourseLessonMetric, number>>,
): Promise<EvalReport<CourseLessonMetric>> {
  const results: CaseResult<CourseLessonMetric>[] = [];
  for (const { request, mentions } of courseLessonCases) {
    const recording = new Recording(llm);
    const drafted = await new CourseLessonWriter(recording).write(request);
    results.push({
      name: `${request.title} (${request.language})`,
      scores: scoreCourseLesson(request, mentions, drafted.ok ? drafted.value : null),
      problem: problemOf(drafted, () => reviewCourseLesson(recording.lastReply)),
    });
  }
  const average = averageOf(
    courseLessonMetrics,
    results.map((r) => r.scores),
  );
  return { cases: results, average, failing: failingMetrics(average, thresholds) };
}
