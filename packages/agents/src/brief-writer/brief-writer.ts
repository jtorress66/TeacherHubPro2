import {
  briefTargets,
  err,
  maxBriefActionLength,
  maxBriefActions,
  maxBriefSummaryLength,
  minBriefActions,
  ok,
  type BriefAction,
  type Result,
} from '@thp/domain';
import type {
  BriefDraft,
  BriefRequest,
  BriefWriter as BriefWriterPort,
  DraftError,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';
import { productIs } from '../drafting/product.ts';

const maxTokens = 1500;

export const briefSystemPrompt = `You are the business assistant of TeacherHubPro, ${productIs}. Each morning you write a short brief for the people who run the company.
They read it and decide; you only suggest.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. The summary: 2 to 5 plain sentences on what changed in the last day, compared with the last week when it helps. Lead with what matters most for the business: paying customers, trials about to end, schools showing interest.
3. Then 1 to 5 suggested actions, most important first. Each has a short title, why it matters, and the page where it is done.
4. Use only the numbers you are given. Never invent figures, names, revenue, trends or events. A quiet day is fine: say so.
5. Visitor questions show what people want to know; suggest a help page or answer to add when several ask the same thing.
6. Never suggest contacting a person whose details you were not given; point to the page where the team can see them.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `Reply with JSON in this shape:
{ "summary": string, "actions": [{ "title": string, "why": string, "target": ${briefTargets.map((t) => `"${t}"`).join(' | ')} }] }
The summary is under ${String(maxBriefSummaryLength)} characters; each title and why under ${String(maxBriefActionLength)}.
Pages: leads (website leads and contact messages), schools (every school, its subscription and its applications), users (everyone who signed up), blog (blog posts: drafts to review and the publishing schedule), seo (how the website does in Google and Bing search).
"lastDay" covers the last 24 hours and "lastWeek" the last 7 days; "trialsEndingSoon" counts trials ending in the next 7 days. "quotesWaiting" counts schools, districts or companies that asked about TeacherHubPro 3 or more days ago and have not been answered: when it is above 0, suggest answering them on the leads page first.
"blog.draftsWaiting" counts blog drafts waiting for the team's review; "blog.nextPostAt" is when the next approved post goes out (Puerto Rico time), or null when none is scheduled.
"seo" lists each search engine connected: "last28Days" are the website's clicks, impressions and average position (1 is the top) in its search results over the last 28 days with settled numbers; "changePercent" compares them with the 28 days before (null when there was nothing before); "almostPageOne" are searches at positions 8 to 20, the easiest to move onto or up page 1. "sample": true means made-up test numbers. An empty list means no search numbers today; then say nothing about search.

`;

/** Numbers the data contains (also without leading zeros: "08" is the 8th), and its periods. */
const knownNumbers = (data: unknown): Set<string> => {
  const found = JSON.stringify(data).match(/\d+/g) ?? [];
  return new Set([...found, ...found.map((n) => String(Number(n))), '24', '7', '1']);
};

/** Whole numbers in the texts that are not in the data. Percentages are left to the reader. */
export function inventedNumbers(texts: readonly string[], data: unknown): string[] {
  const known = knownNumbers(data);
  return texts.flatMap((t) =>
    [...t.matchAll(/(?<![\d.,])(\d+)(?![\d.,]*\s*%)/g)]
      .map((match) => match[1] ?? '')
      .filter((n) => !known.has(n)),
  );
}

const toAction = (json: Readonly<Record<string, unknown>>): BriefAction | null => {
  const title = text(json.title);
  const why = text(json.why);
  const target = briefTargets.find((known) => known === json.target);
  return title === null || why === null || target === undefined ? null : { title, why, target };
};

/** The brief in a reply, or what is wrong with it in plain words. */
export function reviewBrief(reply: LlmResponse, data: unknown): Result<BriefDraft, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; write less.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const summary = text(json.summary);
  if (summary === null) return err('The summary is missing.');
  if (summary.length > maxBriefSummaryLength) {
    return err(`Keep the summary under ${String(maxBriefSummaryLength)} characters.`);
  }
  const raw = objects(json.actions);
  const actions = raw.map(toAction);
  if (actions.some((action) => action === null)) {
    return err(`Each action needs a title, a why, and a target from: ${briefTargets.join(', ')}.`);
  }
  const usable = actions.filter((action): action is BriefAction => action !== null);
  if (usable.length < minBriefActions || usable.length > maxBriefActions) {
    return err(
      `Suggest ${String(minBriefActions)} to ${String(maxBriefActions)} actions, not ${String(usable.length)}.`,
    );
  }
  if (
    usable.some((a) => a.title.length > maxBriefActionLength || a.why.length > maxBriefActionLength)
  ) {
    return err(`Keep each title and why under ${String(maxBriefActionLength)} characters.`);
  }
  const invented = inventedNumbers([summary, ...usable.flatMap((a) => [a.title, a.why])], data);
  if (invented.length > 0) {
    return err(
      `These numbers are not in the data: ${invented.join(', ')}. Use only the numbers given.`,
    );
  }
  return ok({ summary, actions: usable });
}

/**
 * Writes the owner's morning brief from the platform's numbers: counts, subscription states,
 * new leads without contact details, visitors' questions with contact details removed, and the
 * website's search numbers.
 */
export class BriefWriter implements BriefWriterPort {
  constructor(private readonly llm: LlmClient) {}

  write(request: BriefRequest): Promise<Result<BriefDraft, DraftError>> {
    const data = { ...request.snapshot, seo: request.seo };
    return draftWithReview(this.llm, {
      system: briefSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe numbers:\n${JSON.stringify(data)}`,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewBrief(reply, data),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
