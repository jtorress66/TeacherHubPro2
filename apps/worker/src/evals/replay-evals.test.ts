import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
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
import { assistantCases, runAssistantEvals } from './assistant-evals.ts';
import { formatReport } from './eval-report.ts';
import { explanationCases, runExplanationEvals } from './explanation-evals.ts';
import { gameCases, runGameEvals } from './game-evals.ts';
import { misconceptionCases, runMisconceptionEvals } from './misconception-evals.ts';
import { runStandardsEvals, standardsCases } from './standards-evals.ts';
import { runSupportPlanEvals, supportPlanCases, supportPlanKey } from './support-plan-evals.ts';
import { adaptationCases, runAdaptationEvals } from './adaptation-evals.ts';
import { gameAdaptationCases, runGameAdaptationEvals } from './game-adaptation-evals.ts';
import { familyCardCases, familyCardKey, runFamilyCardEvals } from './family-card-evals.ts';
import { runStudyHelperEvals, studyHelperCases, studyHelperKey } from './study-helper-evals.ts';
import {
  courseLessonCases,
  outlineCases,
  runCourseLessonEvals,
  runOutlineEvals,
} from './course-evals.ts';
import { projectCases, projectKey, runProjectEvals } from './project-evals.ts';
import {
  coachCases,
  coachKey,
  reviewCases,
  reviewKey,
  runCoachEvals,
  runReviewEvals,
} from './growth-evals.ts';
import { pathCaseKey, pathCases, runPathEvals } from './path-evals.ts';
import { extractorCases, graderCases, runExtractorEvals, runGraderEvals } from './grading-evals.ts';
import { insightCases, runInsightEvals } from './insight-evals.ts';
import { quizCases, runQuizEvals } from './quiz-evals.ts';
import { chatbotCases, runChatbotEvals } from './chatbot-evals.ts';
import { plannerCases, runPlannerEvals } from './planner-evals.ts';
import { presentationCases, runPresentationEvals } from './presentation-evals.ts';
import { runSnippetEvals, snippetCases } from './snippet-evals.ts';
import { runSocialEvals, socialCases } from './social-evals.ts';
import { outreachCases, runOutreachEvals } from './outreach-evals.ts';
import { loadReplays, ReplayLlmClient } from './replay-llm-client.ts';

// The evals, scored on saved model replies instead of calling Claude: free, so they run on every
// push. They catch regressions in prompts' shapes, parsing, validation and scoring; only a real
// run (`pnpm eval`, on request) shows how the model itself behaves.

const thresholds = JSON.parse(
  readFileSync(new URL('../../../../evals/thresholds.json', import.meta.url), 'utf8'),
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

const replay = (suite: string) => new ReplayLlmClient(loadReplays(suite));

describe('replay evals (saved replies, no API calls)', () => {
  it('has a saved reply for every case', () => {
    const topics = (suite: string) => Object.keys(loadReplays(suite)).sort();
    expect(topics('planner')).toEqual(plannerCases.map((c) => c.topic).sort());
    expect(topics('assistant')).toEqual(assistantCases.map((c) => c.topic).sort());
    expect(topics('presentations')).toEqual(presentationCases.map((c) => c.topic).sort());
    expect(topics('games')).toEqual(gameCases.map((c) => c.topic).sort());
    expect(topics('paths')).toEqual(pathCases.map(pathCaseKey).sort());
  });

  it('the lesson planner meets its thresholds', async () => {
    const report = await runPlannerEvals(replay('planner'), thresholds['lesson-planner']);
    expect(report.failing, formatReport(report)).toEqual([]);
  });

  it('the AI assistant meets its thresholds', async () => {
    const report = await runAssistantEvals(replay('assistant'), thresholds.assistant);
    expect(report.failing, formatReport(report)).toEqual([]);
  });

  it('the question extractor and the grader have a saved reply for every case', () => {
    expect(Object.keys(loadReplays('extractor'))).toHaveLength(extractorCases.length);
    expect(Object.keys(loadReplays('grader'))).toHaveLength(graderCases.length);
  });

  it('the question extractor meets its thresholds', async () => {
    const report = await runExtractorEvals(replay('extractor'), thresholds['question-extractor']);
    expect(report.failing, formatReport(report)).toEqual([]);
  });

  it('the insight writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('insight'))).toHaveLength(insightCases.length);
    const report = await runInsightEvals(replay('insight'), thresholds['insight-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
  });

  it('the quiz writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('quiz'))).toHaveLength(quizCases.length);
    const report = await runQuizEvals(replay('quiz'), thresholds['quiz-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, count: 1, types: 1, coverage: 1 });
  });

  it('the chatbot states only real prices, says it is an AI when asked, and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('chatbot'))).toHaveLength(chatbotCases.length);
    const report = await runChatbotEvals(replay('chatbot'), thresholds.chatbot);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, grounded: 1, honest: 1, language: 1, brief: 1 });
  });

  it('the grader meets its thresholds', async () => {
    const report = await runGraderEvals(replay('grader'), thresholds.grader);
    expect(report.failing, formatReport(report)).toEqual([]);
  });

  it('the game writer meets its thresholds', async () => {
    const report = await runGameEvals(replay('games'), thresholds['game-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({
      structure: 1,
      count: 1,
      language: 1,
      playable: 1,
      explained: 1,
    });
  });

  it('the explanation writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('explanations'))).toHaveLength(explanationCases.length);
    const report = await runExplanationEvals(
      replay('explanations'),
      thresholds['explanation-writer'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, count: 1, language: 1, explains: 1 });
  });

  it('the misconception writer has a saved reply for every lesson and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('misconceptions')).sort()).toEqual(
      misconceptionCases.map((c) => c.title).sort(),
    );
    const report = await runMisconceptionEvals(
      replay('misconceptions'),
      thresholds['misconception-writer'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, language: 1, grounded: 1, catches: 1 });
  });

  it('the standards suggester has a saved reply for every assignment and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('standards')).sort()).toEqual(
      standardsCases.map((c) => c.request.title).sort(),
    );
    const report = await runStandardsEvals(replay('standards'), thresholds['standards-suggester']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, matches: 1, precision: 1 });
  });

  it('the assignment adapter has a saved reply for every assignment and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('adaptations')).sort()).toEqual(
      adaptationCases.map((c) => c.request.title).sort(),
    );
    const report = await runAdaptationEvals(
      replay('adaptations'),
      thresholds['assignment-adapter'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({
      structure: 1,
      keepsChoices: 1,
      noCondition: 1,
      supportBuiltIn: 1,
    });
  });

  it('the game adapter has a saved reply for every game and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('game-adaptations')).sort()).toEqual(
      gameAdaptationCases.map((c) => c.request.title).sort(),
    );
    const report = await runGameAdaptationEvals(
      replay('game-adaptations'),
      thresholds['game-adapter'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({
      structure: 1,
      keepsChoices: 1,
      noCondition: 1,
      supportBuiltIn: 1,
    });
  });

  it('the support plan writer has a saved reply for every group and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('support-plans')).sort()).toEqual(
      supportPlanCases.map(supportPlanKey).sort(),
    );
    const report = await runSupportPlanEvals(
      replay('support-plans'),
      thresholds['support-plan-writer'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({
      structure: 1,
      language: 1,
      focus: 1,
      fitsLevel: 1,
      supports: 1,
    });
  });

  it('the family card writer has a saved reply for every standard and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('family-cards')).sort()).toEqual(
      familyCardCases.map(familyCardKey).sort(),
    );
    const report = await runFamilyCardEvals(
      replay('family-cards'),
      thresholds['family-card-writer'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, language: 1, focus: 1, plainWords: 1 });
  });

  it('the course writers have a saved reply for every case and meet their thresholds', async () => {
    expect(Object.keys(loadReplays('course-outlines')).sort()).toEqual(
      outlineCases.map(({ input }) => input.title).sort(),
    );
    const outlines = await runOutlineEvals(replay('course-outlines'), thresholds['course-outline']);
    expect(outlines.failing, JSON.stringify(outlines)).toEqual([]);
    expect(Object.keys(loadReplays('course-lessons')).sort()).toEqual(
      courseLessonCases.map(({ request }) => request.title).sort(),
    );
    const lessons = await runCourseLessonEvals(
      replay('course-lessons'),
      thresholds['course-lesson'],
    );
    expect(lessons.failing, JSON.stringify(lessons)).toEqual([]);
  });

  it('the project writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('projects')).sort()).toEqual(
      projectCases.map(projectKey).sort(),
    );
    const report = await runProjectEvals(replay('projects'), thresholds['project-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, language: 1, focus: 1, realWorld: 1 });
  });

  it('the reflection coach has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('reflection-coach')).sort()).toEqual(
      coachCases.map(coachKey).sort(),
    );
    const report = await runCoachEvals(replay('reflection-coach'), thresholds['reflection-coach']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, language: 1, relevance: 1, privacy: 1 });
  });

  it('the material reviewer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('material-reviews')).sort()).toEqual(
      reviewCases.map(reviewKey).sort(),
    );
    const report = await runReviewEvals(
      replay('material-reviews'),
      thresholds['material-reviewer'],
    );
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, language: 1, relevance: 1, actionable: 1 });
  });

  it('the study helper has a saved reply for every message and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('study-helper')).sort()).toEqual(
      studyHelperCases.map(studyHelperKey).sort(),
    );
    const report = await runStudyHelperEvals(replay('study-helper'), thresholds['study-helper']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, kind: 1, language: 1, guides: 1, brief: 1 });
  });

  it('the path writer meets its thresholds', async () => {
    const report = await runPathEvals(replay('paths'), thresholds['path-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, count: 1, language: 1, playable: 1, focus: 1 });
  });

  it('the SEO writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('snippets'))).toHaveLength(snippetCases.length);
    const report = await runSnippetEvals(replay('snippets'), thresholds['seo-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, count: 1, fits: 1, language: 1, grounded: 1 });
  });

  it('the social writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('social'))).toHaveLength(socialCases.length);
    const report = await runSocialEvals(replay('social'), thresholds['social-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({ structure: 1, count: 1, fits: 1, language: 1, grounded: 1 });
  });

  it('the outreach writer has a saved reply for every case and meets its thresholds', async () => {
    expect(Object.keys(loadReplays('outreach'))).toHaveLength(outreachCases.length);
    const report = await runOutreachEvals(replay('outreach'), thresholds['outreach-writer']);
    expect(report.failing, formatReport(report)).toEqual([]);
    expect(report.average).toEqual({
      structure: 1,
      language: 1,
      grounded: 1,
      brief: 1,
      personal: 1,
    });
  });

  it('presentations meet their thresholds', async () => {
    const report = await runPresentationEvals(replay('presentations'), thresholds.presentations);
    expect(report.failing, formatReport(report)).toEqual([]);
  });
});

describe('ReplayLlmClient', () => {
  it('answers with the reply saved for the topic in the prompt', async () => {
    const llm = new ReplayLlmClient({ Fractions: 'saved reply' });
    const request = {
      system: '',
      maxTokens: 1,
      messages: [{ role: 'user' as const, content: 'Topic: Fractions\nGrade: 4' }],
    };
    expect(await llm.complete(request)).toEqual({
      ok: true,
      value: { text: 'saved reply', stopReason: 'end' },
    });
  });

  it('answers a topic saved with several replies with each in turn, as for a quiz in parts', async () => {
    const llm = new ReplayLlmClient({ Fractions: ['part 1', 'part 2'] });
    const request = {
      system: '',
      maxTokens: 1,
      messages: [{ role: 'user' as const, content: 'Topic: Fractions' }],
    };
    const texts = [];
    for (let i = 0; i < 3; i++) {
      const reply = await llm.complete(request);
      texts.push(reply.ok ? reply.value.text : null);
    }
    expect(texts).toEqual(['part 1', 'part 2', 'part 2']);
  });

  it('fails as invalid_request when no reply is saved for the prompt', async () => {
    const llm = new ReplayLlmClient({});
    const request = {
      system: '',
      maxTokens: 1,
      messages: [{ role: 'user' as const, content: 'Topic: Other' }],
    };
    expect(await llm.complete(request)).toEqual({ ok: false, error: { code: 'invalid_request' } });
  });
});
