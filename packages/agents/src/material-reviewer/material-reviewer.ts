import {
  checkReviewContent,
  err,
  ok,
  reviewCriteria,
  reviewLimits,
  reviewRatings,
  type MaterialReviewItem,
  type Result,
  type ReviewContent,
  type ReviewCriterion,
  type ReviewRating,
} from '@thp/domain';
import type {
  DraftError,
  LlmClient,
  LlmResponse,
  MaterialReviewer as MaterialReviewerPort,
  ReviewRequest,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';

const maxTokens = 2000;
const limits = reviewLimits;

export const reviewSystemPrompt = `You are a supportive instructional coach reviewing a teacher's own lesson plan.
The review is private advice for that teacher only, never an evaluation. Nothing in the plan changes unless the teacher changes it.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Judge only what the plan says, against each checklist item. Rate an item "strong" when the plan clearly does it, otherwise "improve"; be honest and kind.
3. For every "improve", give one concrete change the teacher could make to this plan, in plain words. A "strong" item may have a suggestion or null.
4. Use only the standard codes that appear in the plan; never invent a code, a study, an author, a statistic, a percentage or a website.
5. Students' names were replaced with [student]. Say "a student" or "students" in the language you write in instead; never use a name or a placeholder in brackets.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `The checklist, in this order:
- "objective": the lesson has a clear, measurable objective students could understand.
- "standards": the activities match the standards the plan names (or, with none, the objective).
- "checks": the teacher checks for understanding during the lesson, not only at the end.
- "differentiation": there is support for students who struggle and a stretch for those who are ready.
- "access": instructions and materials suit the grade's reading level and are accessible to every student, including English learners and students with disabilities.
- "engagement": students actively think, talk or do, not only listen.

Reply with JSON in this shape:
{
  "summary": string,
  "items": [ { "criterion": string, "rating": "strong" | "improve", "note": string, "suggestion": string | null } ]
}
- "summary": 1 or 2 sentences on the plan overall, under ${String(limits.summary)} characters.
- "items": exactly one per checklist item, in the order above, "criterion" being its name; "note" says what the plan does or lacks, under ${String(limits.note)} characters; "suggestion" is one concrete change under ${String(limits.suggestion)} characters.

`;

type Review<T> = Result<T, string>;

const placeholder = /\[[^\]]*\]|\{[^}]*\}|<[^>]*>/u;
const invented = /https?:\/\/|www\.|\bet al\b|\(\s*(?:19|20)\d{2}\s*\)|\d\s*%/iu;
/** A standard code such as 3.NF.A.1 or CCSS.Math.Content.3.NF.A.1. */
const standardCode = /\b[A-Z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+){2,}\b/gu;

/** Every text of a review, for the language and safety checks. */
export const reviewWords = (review: ReviewContent): string =>
  [review.summary, ...review.items.flatMap((i) => [i.note, i.suggestion ?? ''])].join('\n');

const isCriterion = (value: unknown): value is ReviewCriterion =>
  typeof value === 'string' && (reviewCriteria as readonly string[]).includes(value);
const isRating = (value: unknown): value is ReviewRating =>
  typeof value === 'string' && (reviewRatings as readonly string[]).includes(value);

/** Every checklist item once; the order of the reply does not matter. */
function shapeOf(json: Record<string, unknown>): Review<ReviewContent> {
  if (typeof json.summary !== 'string') return err('Give "summary" as text.');
  if (!Array.isArray(json.items)) return err('Give "items" as a list.');
  const byCriterion = new Map<ReviewCriterion, MaterialReviewItem>();
  for (const row of json.items as unknown[]) {
    const item = typeof row === 'object' && row !== null ? (row as Record<string, unknown>) : {};
    if (!isCriterion(item.criterion) || !isRating(item.rating) || typeof item.note !== 'string') {
      return err(
        `Give each item a "criterion" (${reviewCriteria.join(', ')}), a "rating" ("strong" or "improve") and a "note".`,
      );
    }
    if (item.suggestion !== null && typeof item.suggestion !== 'string') {
      return err('Give "suggestion" as text or null.');
    }
    byCriterion.set(item.criterion, {
      criterion: item.criterion,
      rating: item.rating,
      note: item.note,
      suggestion: item.suggestion,
    });
  }
  const items = reviewCriteria.flatMap((c) => {
    const item = byCriterion.get(c);
    return item === undefined ? [] : [item];
  });
  if (items.length !== reviewCriteria.length || json.items.length !== reviewCriteria.length) {
    return err(`Give exactly one item for each of: ${reviewCriteria.join(', ')}.`);
  }
  return ok({ summary: json.summary, items });
}

/** The review in a reply, checked against the plan, or what is wrong with it. */
export function reviewMaterial(reply: LlmResponse, request: ReviewRequest): Review<ReviewContent> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep it shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const shape = shapeOf(json);
  if (!shape.ok) return shape;
  const checked = checkReviewContent(shape.value);
  if (!checked.ok) {
    return err(
      checked.error.code === 'required'
        ? 'Give a concrete "suggestion" for every item rated "improve".'
        : `Keep "summary" under ${String(limits.summary)}, each "note" under ${String(limits.note)} and each "suggestion" under ${String(limits.suggestion)} characters.`,
    );
  }
  const words = reviewWords(checked.value);
  if (placeholder.test(words)) {
    return err('Write "a student" or plain words instead of anything in brackets.');
  }
  if (invented.test(words)) {
    return err('Cite no study, author, statistic, percentage or website.');
  }
  const planText = JSON.stringify(request.plan);
  const named = words.match(standardCode) ?? [];
  if (named.some((code) => !planText.includes(code))) {
    return err('Name no standard code that is not in the plan.');
  }
  const evidence = languageEvidence(words);
  if (evidence.hits > 0 && evidence.language !== request.language) {
    return err(`Write every text in ${languageNames[request.language]}.`);
  }
  return ok(checked.value);
}

/**
 * Reviews one of a teacher's lesson plans against a fixed checklist. It is sent the plan's
 * teaching content with students' names taken out, and the class's subject and grade.
 */
export class MaterialReviewer implements MaterialReviewerPort {
  constructor(private readonly llm: LlmClient) {}

  review(request: ReviewRequest): Promise<Result<ReviewContent, DraftError>> {
    const details = JSON.stringify({
      subject: request.subject,
      grade: request.grade,
      plan: request.plan,
    });
    return draftWithReview(this.llm, {
      system: reviewSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe lesson plan: ${details}`,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewMaterial(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
