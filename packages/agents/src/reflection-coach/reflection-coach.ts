import {
  checkCoaching,
  err,
  ok,
  reflectionLimits,
  type Coaching,
  type GrowthFocus,
  type Result,
} from '@thp/domain';
import type {
  CoachRequest,
  DraftError,
  LlmClient,
  LlmResponse,
  ReflectionCoach as ReflectionCoachPort,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';

const maxTokens = 1500;
const limits = reflectionLimits;

export const coachSystemPrompt = `You are a supportive instructional coach for school teachers.
A teacher reflected on one of their lessons. You answer privately, to that teacher only: this is for their own growth, never an evaluation.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Start from what the teacher wrote: name real strengths in it, and suggest strategies that fit what went wrong and what they want to try. Be warm, specific and practical; never judge or grade the teacher.
3. Suggest well-known classroom practices (for example think-pair-share, exit tickets, wait time, worked examples, sentence frames) described in plain words. Never cite studies, authors, books, statistics, percentages or websites, and never invent facts about the class.
4. Students' names were replaced with [student]. Say "a student" or "students" in the language you write in instead; never use a name or a placeholder in brackets.
5. If the teacher mentions a student's safety, wellbeing or a serious concern, gently suggest they follow their school's procedures and talk to a counsellor or administrator.
6. Keep every suggestion something one teacher can do in an ordinary classroom with no extra cost.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `Reply with JSON in this shape:
{
  "strengths": [ string ],
  "strategies": [ { "name": string, "how": string } ],
  "nextStep": string
}
- "strengths": ${String(limits.strengths.min)} to ${String(limits.strengths.max)} things that went well or that the teacher did well, each one sentence under ${String(limits.strength)} characters.
- "strategies": ${String(limits.strategies.min)} to ${String(limits.strategies.max)} teaching strategies to try, each with a short "name" under ${String(limits.strategyName)} characters and "how" to use it in this teacher's lesson in 1 to 3 sentences under ${String(limits.strategyHow)} characters.
- "nextStep": one small, concrete thing to do in the next lesson, under ${String(limits.nextStep)} characters.

`;

/** What each focus means, in the prompt. */
const focusWords: Readonly<Record<GrowthFocus, string>> = {
  questioning: 'questioning and class discussion',
  feedback: 'feedback to students',
  differentiation: 'differentiation for different learners',
  engagement: 'student engagement',
  routines: 'classroom routines and transitions',
  assessment: 'checking for understanding and assessment',
  data_use: 'using student results to plan teaching',
};

type Review<T> = Result<T, string>;

const strings = (value: unknown): string[] | null =>
  Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : null;

/** Brackets, braces or angle brackets: a placeholder or a name left in brackets. */
const placeholder = /\[[^\]]*\]|\{[^}]*\}|<[^>]*>/u;
/** Links, citations and statistics the coach must never invent. */
const invented = /https?:\/\/|www\.|\bet al\b|\(\s*(?:19|20)\d{2}\s*\)|\d\s*%/iu;

/** Every text of a coaching reply, for the language and safety checks. */
export const coachingWords = (coaching: Coaching): string =>
  [
    ...coaching.strengths,
    ...coaching.strategies.flatMap((s) => [s.name, s.how]),
    coaching.nextStep,
  ].join('\n');

function shapeOf(json: Record<string, unknown>): Review<Coaching> {
  const strengths = strings(json.strengths);
  if (strengths === null) return err('Give "strengths" as a list of text.');
  if (!Array.isArray(json.strategies)) return err('Give "strategies" as a list.');
  const strategies = [];
  for (const row of json.strategies as unknown[]) {
    const item = typeof row === 'object' && row !== null ? (row as Record<string, unknown>) : {};
    if (typeof item.name !== 'string' || typeof item.how !== 'string') {
      return err('Give each of the "strategies" a "name" and a "how" as text.');
    }
    strategies.push({ name: item.name, how: item.how });
  }
  if (typeof json.nextStep !== 'string') return err('Give "nextStep" as text.');
  return ok({ strengths, strategies, nextStep: json.nextStep });
}

const fixFor: Readonly<Record<string, string>> = {
  strengths: `Give ${String(limits.strengths.min)} to ${String(limits.strengths.max)} "strengths", each under ${String(limits.strength)} characters.`,
  strategies: `Give ${String(limits.strategies.min)} to ${String(limits.strategies.max)} "strategies", names under ${String(limits.strategyName)} and "how" under ${String(limits.strategyHow)} characters.`,
  nextStep: `Give one "nextStep" under ${String(limits.nextStep)} characters.`,
};

/** The coaching in a reply, checked, or what is wrong with it. */
export function reviewCoaching(reply: LlmResponse, request: CoachRequest): Review<Coaching> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep it shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const shape = shapeOf(json);
  if (!shape.ok) return shape;
  const checked = checkCoaching(shape.value);
  if (!checked.ok) return err(fixFor[checked.error.field] ?? 'Keep every part within its limits.');
  const words = coachingWords(checked.value);
  if (placeholder.test(words)) {
    return err('Write "a student" or plain words instead of anything in brackets.');
  }
  if (invented.test(words)) {
    return err('Cite no study, author, statistic, percentage or website; describe practices only.');
  }
  const evidence = languageEvidence(words);
  if (evidence.hits > 0 && evidence.language !== request.language) {
    return err(`Write every text in ${languageNames[request.language]}.`);
  }
  return ok(checked.value);
}

/**
 * Answers a teacher's lesson reflection with strengths, strategies and one next step. It is sent
 * the teacher's answers with students' names already taken out, the focus of their goal and the
 * lesson's subject, grade and standards: no student's results.
 */
export class ReflectionCoach implements ReflectionCoachPort {
  constructor(private readonly llm: LlmClient) {}

  coach(request: CoachRequest): Promise<Result<Coaching, DraftError>> {
    const details = JSON.stringify({
      focus: request.focus === null ? null : focusWords[request.focus],
      lesson: request.lesson,
      wentWell: request.answers.wentWell,
      didNotGoWell: request.answers.didnt,
      wantsToTryNext: request.answers.tryNext,
    });
    return draftWithReview(this.llm, {
      system: coachSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe reflection: ${details}`,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewCoaching(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
