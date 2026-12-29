import { readFileSync } from 'node:fs';
import { AnthropicLlmClient } from '@thp/adapters';
import type {
  ContentMetric,
  ExtractorMetric,
  ExplanationMetric,
  MisconceptionMetric,
  StandardsMetric,
  SupportPlanMetric,
  AdaptationMetric,
  GameAdaptationMetric,
  FamilyCardMetric,
  ProjectMetric,
  CourseLessonMetric,
  OutlineMetric,
  CoachMetric,
  ReviewMetric,
  StudyHelperMetric,
  GameMetric,
  PathMetric,
  InsightMetric,
  QuizMetric,
  ChatMetric,
  SnippetMetric,
  SocialMetric,
  OutreachMetric,
  GraderMetric,
  PlanMetric,
  PresentationMetric,
} from '@thp/agents';
import { runAssistantEvals } from './evals/assistant-evals.ts';
import { formatReport, type EvalReport } from './evals/eval-report.ts';
import { runExplanationEvals } from './evals/explanation-evals.ts';
import { runMisconceptionEvals } from './evals/misconception-evals.ts';
import { runStandardsEvals } from './evals/standards-evals.ts';
import { runSupportPlanEvals } from './evals/support-plan-evals.ts';
import { runAdaptationEvals } from './evals/adaptation-evals.ts';
import { runGameAdaptationEvals } from './evals/game-adaptation-evals.ts';
import { runFamilyCardEvals } from './evals/family-card-evals.ts';
import { runStudyHelperEvals } from './evals/study-helper-evals.ts';
import { runCourseLessonEvals, runOutlineEvals } from './evals/course-evals.ts';
import { runProjectEvals } from './evals/project-evals.ts';
import { runCoachEvals, runReviewEvals } from './evals/growth-evals.ts';
import { studyHelperClaude } from './study-helper-model.ts';
import { runGameEvals } from './evals/game-evals.ts';
import { runInsightEvals } from './evals/insight-evals.ts';
import { runQuizEvals } from './evals/quiz-evals.ts';
import { runChatbotEvals } from './evals/chatbot-evals.ts';
import { runPathEvals } from './evals/path-evals.ts';
import { chooseSuites } from './evals/choose-suites.ts';
import { runExtractorEvals, runGraderEvals } from './evals/grading-evals.ts';
import { runPlannerEvals } from './evals/planner-evals.ts';
import { runPresentationEvals } from './evals/presentation-evals.ts';
import { runSnippetEvals } from './evals/snippet-evals.ts';
import { runSocialEvals } from './evals/social-evals.ts';
import { runOutreachEvals } from './evals/outreach-evals.ts';

/**
 * CLI: `pnpm eval` (or `pnpm eval -- grader game` for some suites). Runs the agents against real
 * Claude on fixed cases and exits non-zero when an average drops below evals/thresholds.json.
 * Needs ANTHROPIC_API_KEY; costs real money.
 */
const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? '';
if (apiKey === '') {
  process.stderr.write('ANTHROPIC_API_KEY is required to run the evals against Claude.\n');
  process.exit(1);
}
const model = process.env.ANTHROPIC_MODEL?.trim() ?? '';
const thresholds = JSON.parse(
  readFileSync(new URL('../../../evals/thresholds.json', import.meta.url), 'utf8'),
) as {
  'lesson-planner': Record<PlanMetric, number>;
  assistant: Record<ContentMetric, number>;
  presentations: Record<PresentationMetric, number>;
  'question-extractor': Record<ExtractorMetric, number>;
  grader: Record<GraderMetric, number>;
  'game-writer': Record<GameMetric, number>;
  'explanation-writer': Record<ExplanationMetric, number>;
  'misconception-writer': Record<MisconceptionMetric, number>;
  'standards-suggester': Record<StandardsMetric, number>;
  'support-plan-writer': Record<SupportPlanMetric, number>;
  'assignment-adapter': Record<AdaptationMetric, number>;
  'game-adapter': Record<GameAdaptationMetric, number>;
  'family-card-writer': Record<FamilyCardMetric, number>;
  'study-helper': Record<StudyHelperMetric, number>;
  'project-writer': Record<ProjectMetric, number>;
  'course-outline': Record<OutlineMetric, number>;
  'course-lesson': Record<CourseLessonMetric, number>;
  'reflection-coach': Record<CoachMetric, number>;
  'material-reviewer': Record<ReviewMetric, number>;
  'path-writer': Record<PathMetric, number>;
  'insight-writer': Record<InsightMetric, number>;
  'quiz-writer': Record<QuizMetric, number>;
  chatbot: Record<ChatMetric, number>;
  'seo-writer': Record<SnippetMetric, number>;
  'social-writer': Record<SocialMetric, number>;
  'outreach-writer': Record<OutreachMetric, number>;
};

const llm = new AnthropicLlmClient({
  apiKey,
  ...(model === '' ? {} : { model }),
  timeoutMs: 300_000,
});

/** The study helper runs on Haiku in the app, so its evals do too. */
const helperLlm = new AnthropicLlmClient({ apiKey, ...studyHelperClaude, timeoutMs: 300_000 });

// A refused key would fail every case as "unavailable"; say so plainly instead, before any cost.
if ((await llm.checkKey()) === 'refused') {
  process.stderr.write('Claude refused ANTHROPIC_API_KEY (expired, deleted or wrong).\n');
  process.exit(1);
}

const suites: readonly [string, () => Promise<EvalReport<string>>][] = [
  ['Lesson planner evals', () => runPlannerEvals(llm, thresholds['lesson-planner'])],
  ['AI assistant evals', () => runAssistantEvals(llm, thresholds.assistant)],
  ['Presentation evals', () => runPresentationEvals(llm, thresholds.presentations)],
  ['Question extractor evals', () => runExtractorEvals(llm, thresholds['question-extractor'])],
  ['Grader evals', () => runGraderEvals(llm, thresholds.grader)],
  ['Game writer evals', () => runGameEvals(llm, thresholds['game-writer'])],
  ['Explanation writer evals', () => runExplanationEvals(llm, thresholds['explanation-writer'])],
  [
    'Misconception writer evals',
    () => runMisconceptionEvals(llm, thresholds['misconception-writer']),
  ],
  ['Standards suggester evals', () => runStandardsEvals(llm, thresholds['standards-suggester'])],
  ['Support plan writer evals', () => runSupportPlanEvals(llm, thresholds['support-plan-writer'])],
  ['Assignment adapter evals', () => runAdaptationEvals(llm, thresholds['assignment-adapter'])],
  ['Game adapter evals', () => runGameAdaptationEvals(llm, thresholds['game-adapter'])],
  ['Family card writer evals', () => runFamilyCardEvals(llm, thresholds['family-card-writer'])],
  ['Study helper evals', () => runStudyHelperEvals(helperLlm, thresholds['study-helper'])],
  ['Course outline evals', () => runOutlineEvals(llm, thresholds['course-outline'])],
  ['Course lesson evals', () => runCourseLessonEvals(llm, thresholds['course-lesson'])],
  ['Project writer evals', () => runProjectEvals(llm, thresholds['project-writer'])],
  ['Reflection coach evals', () => runCoachEvals(llm, thresholds['reflection-coach'])],
  ['Material reviewer evals', () => runReviewEvals(llm, thresholds['material-reviewer'])],
  ['Path writer evals', () => runPathEvals(llm, thresholds['path-writer'])],
  ['Insight writer evals', () => runInsightEvals(llm, thresholds['insight-writer'])],
  ['Quiz writer evals', () => runQuizEvals(llm, thresholds['quiz-writer'])],
  ['Chatbot evals', () => runChatbotEvals(llm, thresholds.chatbot)],
  ['SEO writer evals', () => runSnippetEvals(llm, thresholds['seo-writer'])],
  ['Social writer evals', () => runSocialEvals(llm, thresholds['social-writer'])],
  ['Outreach writer evals', () => runOutreachEvals(llm, thresholds['outreach-writer'])],
];

let failed = false;
for (const [title, run] of chooseSuites(suites, process.argv.slice(2))) {
  const report = await run();
  process.stdout.write(`${title}\n${formatReport(report)}\n\n`);
  failed ||= report.failing.length > 0;
}
if (failed) process.exit(1);
