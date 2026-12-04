import {
  blogCategories,
  blogLinkablePaths,
  blogTopicCount,
  err,
  isBlogCategory,
  maxBlogDescriptionLength,
  maxBlogTitleLength,
  ok,
  siteLinkFor,
  type BlogDraftText,
  type BlogTopic,
  type ChatFacts,
  type Language,
  type Result,
} from '@thp/domain';
import type {
  BlogPostRequest,
  BlogPostWriter,
  BlogTopicRequest,
  BlogTopicSuggester,
  BlogTranslationRequest,
  BlogTranslator,
  DraftError,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { inventedAmounts } from '../chatbot/chatbot.ts';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';

// The blog's AI writers. Each drafts; a super admin reads, edits and publishes.

export const retry = (problem: string) =>
  `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`;

export const factsBlock = (facts: ChatFacts) =>
  `TeacherHubPro facts (the only facts you may state about the product):\n${JSON.stringify(facts)}\nPlan names: Individual monthly, Individual yearly, School, District. The free trial lasts the trialDays and needs no payment card.\n\n`;

const minDescription = 50;

/** How long a drafted body may be, in characters, and how to ask for the right length. */
export interface BodyLength {
  readonly min: number;
  readonly max: number;
  readonly ask: string;
}

const articleLength: BodyLength = {
  min: 2500,
  max: 14_000,
  ask: 'Write an article of about 800 to 1,200 words.',
};

const markdownLinks = /\[([^\]]+)\]\(([^)\s]+)\)/gu;
export const headings = (body: string) =>
  body.split('\n').filter((line) => /^##\s/u.test(line)).length;
export const links = (body: string) => [...body.matchAll(markdownLinks)].length;

/** The article with each site link moved to the language; an error names any other link. */
export function localizeLinks(body: string, locale: Language): Result<string, string> {
  const refused: string[] = [];
  const localized = body.replace(markdownLinks, (whole, label: string, href: string) => {
    const link = siteLinkFor(href, locale);
    if (link === null) {
      refused.push(href);
      return whole;
    }
    return `[${label}](${link})`;
  });
  return refused.length === 0
    ? ok(localized)
    : err(
        `These links are not TeacherHubPro pages you may use: ${refused.join(', ')}. Link only to the pages listed, or leave the link out.`,
      );
}

/** The title, description and body in a reply, checked; or what is wrong with it. */
export function reviewText(
  reply: LlmResponse,
  locale: Language,
  facts: ChatFacts | null,
  length: BodyLength = articleLength,
): Result<BlogDraftText, string> {
  if (reply.stopReason === 'max_tokens')
    return err('The reply was cut off; write a shorter article.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const title = text(json.title);
  const description = text(json.description);
  const body = text(json.body);
  if (title === null || description === null || body === null) {
    return err('Give a title, a description and a body.');
  }
  if (title.length > maxBlogTitleLength)
    return err(`Keep the title under ${String(maxBlogTitleLength)} characters.`);
  if (description.length < minDescription || description.length > maxBlogDescriptionLength) {
    return err(`Write a description of ${String(minDescription)} to 160 characters.`);
  }
  if (body.length < length.min || body.length > length.max) return err(length.ask);
  const amounts = facts === null ? [] : inventedAmounts(`${title} ${description} ${body}`, facts);
  if (amounts.length > 0) {
    return err(
      `These prices are not TeacherHubPro's: ${amounts.join(', ')}. State only the prices in the facts.`,
    );
  }
  const localized = localizeLinks(body, locale);
  if (!localized.ok) return localized;
  return ok({ title, description, body: localized.value });
}

export const blogTopicSystemPrompt = `You are the content strategist of TeacherHubPro, an AI workspace for teachers, schools and homeschool families. You suggest blog topics that teachers really search for, so the posts bring them to the website.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Suggest topics that solve a real classroom problem: planning, grading, families, classroom AI, Puerto Rico standards, or running a school. Write titles the way a teacher would search.
3. Each topic must fit what TeacherHubPro really does, from the facts. Never invent features or prices.
4. Never repeat a title the blog already has. When visitors asked about something, prefer a topic that answers them.`;

export const topicPrefix = `Reply with JSON in this shape:
{ "topics": [{ "title": string, "angle": string, "category": ${blogCategories.map((c) => `"${c}"`).join(' | ')} }] }
Give ${String(blogTopicCount.min)} to ${String(blogTopicCount.max)} topics. "angle" is one sentence on what the post covers and why it helps.

`;

export class BlogTopicAgent implements BlogTopicSuggester {
  constructor(private readonly llm: LlmClient) {}

  suggest(request: BlogTopicRequest): Promise<Result<readonly BlogTopic[], DraftError>> {
    const stablePrefix = `${topicPrefix}${factsBlock(request.facts)}`;
    return suggestTopics(this.llm, blogTopicSystemPrompt, stablePrefix, request);
  }
}

/** Asks for topics in the language, none repeating a title the site already has. */
export function suggestTopics(
  llm: LlmClient,
  system: string,
  stablePrefix: string,
  request: BlogTopicRequest,
): Promise<Result<readonly BlogTopic[], DraftError>> {
  const existing = new Set(request.existingTitles.map((t) => t.toLowerCase()));
  return draftWithReview(llm, {
    system,
    prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nTitles the blog already has:\n${JSON.stringify(request.existingTitles)}\n\nWhat website visitors asked recently:\n${JSON.stringify(request.visitorQuestions)}`,
    stablePrefix,
    maxTokens: 1500,
    review: (reply) => {
      const json = parseJsonObject(reply.text);
      if (json === null) return err('The reply was not one JSON object.');
      const topics = objects(json.topics).map((item) => ({
        title: text(item.title),
        angle: text(item.angle),
        category: item.category,
      }));
      if (topics.length < blogTopicCount.min || topics.length > blogTopicCount.max) {
        return err(`Give ${String(blogTopicCount.min)} to ${String(blogTopicCount.max)} topics.`);
      }
      const usable: BlogTopic[] = [];
      for (const topic of topics) {
        if (topic.title === null || topic.angle === null)
          return err('Each topic needs a title and an angle.');
        if (!isBlogCategory(topic.category))
          return err(`Use only these categories: ${blogCategories.join(', ')}.`);
        if (existing.has(topic.title.toLowerCase()))
          return err(`The blog already has "${topic.title}".`);
        usable.push({ title: topic.title, angle: topic.angle, category: topic.category });
      }
      return ok(usable);
    },
    retry,
  });
}

export const blogPostSystemPrompt = `You are a writer for the TeacherHubPro blog. TeacherHubPro is an AI workspace for teachers, schools and homeschool families. You write practical, friendly posts that help teachers first and mention TeacherHubPro only where it truly helps.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write about 800 to 1,200 words in Markdown: short paragraphs, 3 to 6 "## " headings, lists where they help. No title heading in the body.
3. Never invent facts: no statistics, studies, quotes, prices or features that are not in the facts. When you mention TeacherHubPro, say only what the facts say it does.
4. Link only to the TeacherHubPro pages listed, as Markdown links, at most 3. Never link to other websites.
5. The description is 50 to 160 characters, written for search results.
6. Students are minors: never use real student names or personal details in examples.`;

/** The site pages a draft may link to, as the prompts list them. */
export const linkablePages = `TeacherHubPro pages you may link to (use these exact paths, with the post's language in place of "en"): ${blogLinkablePaths.map((path) => `/en${path}`).join(', ')}.`;

const postPrefix = `Reply with JSON in this shape:
{ "title": string, "description": string, "body": string }
${linkablePages}

`;

export class BlogPostAgent implements BlogPostWriter {
  constructor(private readonly llm: LlmClient) {}

  write(request: BlogPostRequest): Promise<Result<BlogDraftText, DraftError>> {
    const stablePrefix = `${postPrefix}${factsBlock(request.facts)}`;
    return draftWithReview(this.llm, {
      system: blogPostSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe topic:\n${JSON.stringify(request.topic)}`,
      stablePrefix,
      maxTokens: 6000,
      review: (reply) => reviewText(reply, request.language, request.facts),
      retry,
    });
  }
}

export const blogTranslationSystemPrompt = `You translate TeacherHubPro blog posts for teachers who read another language. Write as a native teacher-facing writer would, not word for word, so the post reads naturally and uses the words teachers search for in that language.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Keep every "## " heading, list and Markdown link; translate link text, never change link paths.
3. Never add facts, prices or features that are not in the original.
4. The description stays 50 to 160 characters.`;

const translationPrefix = `Reply with JSON in this shape:
{ "title": string, "description": string, "body": string }

`;

export class BlogTranslationAgent implements BlogTranslator {
  constructor(private readonly llm: LlmClient) {}

  translate(request: BlogTranslationRequest): Promise<Result<BlogDraftText, DraftError>> {
    const original = request.text;
    return draftWithReview(this.llm, {
      system: blogTranslationSystemPrompt,
      prompt: `${translationPrefix}Translate from ${languageNames[request.from]} into ${languageNames[request.to]}.\n\nThe post:\n${JSON.stringify(original)}`,
      stablePrefix: translationPrefix,
      maxTokens: 6000,
      review: (reply) => {
        // A translation is about as long as its original: a free resource is shorter than an
        // article, and a few languages run longer.
        const length: BodyLength = {
          min: Math.min(articleLength.min, Math.floor(original.body.length * 0.6)),
          max: Math.max(articleLength.max, Math.ceil(original.body.length * 1.8)),
          ask: 'Translate the whole text, about as long as the original.',
        };
        const reviewed = reviewText(reply, request.to, null, length);
        if (!reviewed.ok) return reviewed;
        if (headings(reviewed.value.body) !== headings(original.body)) {
          return err('Keep every "## " heading of the original.');
        }
        if (links(reviewed.value.body) !== links(original.body)) {
          return err('Keep every link of the original.');
        }
        return reviewed;
      },
      retry,
    });
  }
}
