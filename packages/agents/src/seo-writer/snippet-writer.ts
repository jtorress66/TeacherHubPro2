import {
  checkSnippet,
  err,
  ok,
  type ChatFacts,
  type Result,
  type SnippetCandidate,
} from '@thp/domain';
import type { DraftError, LlmClient, LlmResponse, SnippetDraft, SnippetWriter } from '@thp/ports';
import { inventedAmounts } from '../chatbot/chatbot.ts';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';
import { productIs } from '../drafting/product.ts';

// The SEO agent's writer: better search titles and descriptions for blog posts and free
// resources. It drafts; a super admin uses or dismisses each one on the SEO page.

export const snippetSystemPrompt = `You are the search editor of TeacherHubPro, ${productIs}. You rewrite the search title and description of blog posts and free resources so teachers who search for them want to click.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write each post's title, description and reason in that post's language.
3. Say only what the post says. Never invent statistics, studies, quotes, prices, features or promises. Never mention TeacherHubPro features the post does not mention.
4. The title is 30 to 60 characters (15 to 30 in Chinese): what the post helps with, in the words a teacher would search. Lead with the most important words.
5. The description is 70 to 160 characters (35 to 80 in Chinese): what the reader gets, in a plain, friendly sentence. No clickbait.
6. Fix what each post's reasons name: too short, too long, missing, or seen in Google but rarely clicked.
7. "why" is one short sentence on what you changed and why it should do better.`;

const shape = `Reply with JSON in this shape:
{ "fixes": [{ "id": string, "title": string, "description": string, "why": string }] }
Give one fix for each post, using the post's "id".

`;

export const snippetRetry = (problem: string) =>
  `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`;

const idOf = (c: Pick<SnippetCandidate, 'postId' | 'locale'>) => `${c.postId}/${c.locale}`;

/** What the model is told about one post: never anything about people. */
const brief = (c: SnippetCandidate) => ({
  id: idOf(c),
  language: languageNames[c.locale],
  reasons: c.reasons,
  title: c.title,
  description: c.description,
  start: c.excerpt,
  ...(c.search === null ? {} : { google28Days: c.search }),
});

/** The usable fix for one post, or why it cannot be used. */
function reviewFix(
  item: Readonly<Record<string, unknown>>,
  candidate: SnippetCandidate,
  facts: ChatFacts,
): Result<SnippetDraft, string> {
  const title = text(item.title);
  const description = text(item.description);
  const why = text(item.why);
  if (title === null || description === null || why === null) {
    return err('needs a title, a description and a why');
  }
  const fits = checkSnippet({ title, description }, candidate.locale);
  if (!fits.ok) return fits;
  const said = `${fits.value.title} ${fits.value.description}`;
  const shown = languageEvidence(said);
  if (shown.language !== candidate.locale && (shown.hits >= 2 || candidate.locale === 'zh')) {
    return err(`write it in ${languageNames[candidate.locale]}`);
  }
  const amounts = inventedAmounts(said, facts);
  if (amounts.length > 0) return err(`do not state prices (${amounts.join(', ')})`);
  if (fits.value.title === candidate.title && fits.value.description === candidate.description) {
    return err('change the title or the description');
  }
  return ok({
    postId: candidate.postId,
    locale: candidate.locale,
    title: fits.value.title,
    description: fits.value.description,
    why: why.slice(0, 300),
  });
}

/**
 * Every fix that can be used. Ones that do not fit are dropped; when none can be used, the
 * problems are named so the model can try once more.
 */
export function reviewSnippets(
  reply: LlmResponse,
  candidates: readonly SnippetCandidate[],
  facts: ChatFacts,
): Result<readonly SnippetDraft[], string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const byId = new Map(candidates.map((c) => [idOf(c), c]));
  const usable: SnippetDraft[] = [];
  const problems: string[] = [];
  for (const item of objects(json.fixes)) {
    const id = text(item.id);
    const candidate = id === null ? undefined : byId.get(id);
    if (candidate === undefined || usable.some((d) => idOf(d) === id)) continue;
    const fix = reviewFix(item, candidate, facts);
    if (fix.ok) usable.push(fix.value);
    else problems.push(`"${idOf(candidate)}": ${fix.error}`);
  }
  if (usable.length === 0) {
    return err(
      problems.length === 0 ? 'Give one fix for each post id.' : `${problems.join('; ')}.`,
    );
  }
  return ok(usable);
}

export class SnippetAgent implements SnippetWriter {
  constructor(private readonly llm: LlmClient) {}

  async write(request: {
    readonly candidates: readonly SnippetCandidate[];
    readonly facts: ChatFacts;
  }): Promise<Result<readonly SnippetDraft[], DraftError>> {
    if (request.candidates.length === 0) return ok([]);
    return draftWithReview(this.llm, {
      system: snippetSystemPrompt,
      prompt: `${shape}The posts:\n${JSON.stringify(request.candidates.map(brief))}`,
      stablePrefix: shape,
      maxTokens: 1000 * request.candidates.length + 1000,
      review: (reply) => reviewSnippets(reply, request.candidates, request.facts),
      retry: snippetRetry,
    });
  }
}
