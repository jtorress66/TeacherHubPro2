import {
  checkSocialText,
  err,
  ok,
  socialChannels,
  type ChatFacts,
  type Result,
  type SocialChannel,
  type SocialSource,
} from '@thp/domain';
import type { DraftError, LlmClient, LlmResponse, SocialDraft, SocialWriter } from '@thp/ports';
import { inventedAmounts } from '../chatbot/chatbot.ts';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';
import { productIs, productVoice } from '../drafting/product.ts';

// The marketing writer: each Monday, a LinkedIn post and a YouTube community post about the
// week's blog posts. It drafts; the founder copies each to the network and marks it posted.

export const socialSystemPrompt = `You write the social media posts of TeacherHubPro, ${productIs}. Each week you announce its new blog posts to teachers on LinkedIn and on the YouTube channel's community tab. ${productVoice}
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write each post in its blog post's language.
3. Say only what the blog post says. Never invent statistics, studies, quotes, prices, features, results or numbers that are not in the post.
4. LinkedIn: 150 to 1,300 characters. Open with a line that speaks to a teacher's real problem, give one or two useful points from the post, and end with up to three hashtags. Friendly and professional, no clickbait, no emoji walls.
5. YouTube community post: 80 to 500 characters, one or two short sentences that make teachers want to read the post.
6. Never include links or web addresses: the post's link is added for you.
7. Never mention students by name.`;

const shape = `Reply with JSON in this shape:
{ "posts": [{ "id": string, "channel": "linkedin" | "youtube", "text": string }] }
Give one "linkedin" and one "youtube" post for each blog post, using the blog post's "id".

`;

const idOf = (s: Pick<SocialSource, 'postId' | 'locale'>) => `${s.postId}/${s.locale}`;

const brief = (s: SocialSource) => ({
  id: idOf(s),
  language: languageNames[s.locale],
  title: s.title,
  description: s.description,
  start: s.excerpt,
});

const numbersIn = (value: string) => value.match(/\d+(?:[.,]\d+)?/gu) ?? [];

function reviewDraft(
  item: Readonly<Record<string, unknown>>,
  source: SocialSource,
  facts: ChatFacts,
): Result<SocialDraft, string> {
  const channel = text(item.channel);
  if (channel === null || !(socialChannels as readonly string[]).includes(channel)) {
    return err('"channel" must be "linkedin" or "youtube"');
  }
  const fits = checkSocialText(channel as SocialChannel, text(item.text) ?? '');
  if (!fits.ok) return fits;
  const shown = languageEvidence(fits.value);
  if (shown.language !== source.locale && shown.hits >= 2) {
    return err(`write it in ${languageNames[source.locale]}`);
  }
  const stated = `${source.title} ${source.description} ${source.excerpt}`;
  const invented = numbersIn(fits.value).filter((n) => !stated.includes(n));
  if (invented.length > 0)
    return err(`use only numbers the post states (not ${invented.join(', ')})`);
  if (inventedAmounts(fits.value, facts).length > 0) return err('do not state prices');
  return ok({
    postId: source.postId,
    locale: source.locale,
    channel: channel as SocialChannel,
    text: fits.value,
  });
}

/**
 * Every draft that can be used. Ones that do not fit are dropped; when none can be used, the
 * problems are named so the model can try once more.
 */
export function reviewSocialPosts(
  reply: LlmResponse,
  sources: readonly SocialSource[],
  facts: ChatFacts,
): Result<readonly SocialDraft[], string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const byId = new Map(sources.map((s) => [idOf(s), s]));
  const usable: SocialDraft[] = [];
  const problems: string[] = [];
  for (const item of objects(json.posts)) {
    const id = text(item.id);
    const source = id === null ? undefined : byId.get(id);
    if (source === undefined) continue;
    const draft = reviewDraft(item, source, facts);
    if (!draft.ok) {
      problems.push(`"${idOf(source)}" ${text(item.channel) ?? ''}: ${draft.error}`);
      continue;
    }
    const taken = usable.some(
      (d) => idOf(d) === idOf(draft.value) && d.channel === draft.value.channel,
    );
    if (!taken) usable.push(draft.value);
  }
  if (usable.length === 0) {
    return err(
      problems.length === 0 ? 'Give the posts for each blog post id.' : `${problems.join('; ')}.`,
    );
  }
  return ok(usable);
}

export class SocialAgent implements SocialWriter {
  constructor(private readonly llm: LlmClient) {}

  async write(request: {
    readonly sources: readonly SocialSource[];
    readonly facts: ChatFacts;
  }): Promise<Result<readonly SocialDraft[], DraftError>> {
    if (request.sources.length === 0) return ok([]);
    return draftWithReview(this.llm, {
      system: socialSystemPrompt,
      prompt: `${shape}The blog posts:\n${JSON.stringify(request.sources.map(brief))}`,
      stablePrefix: shape,
      maxTokens: 1000 * request.sources.length + 1000,
      review: (reply) => reviewSocialPosts(reply, request.sources, request.facts),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
