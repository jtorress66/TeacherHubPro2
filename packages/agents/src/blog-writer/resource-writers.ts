import { err, type BlogDraftText, type BlogTopic, type Result } from '@thp/domain';
import type {
  BlogPostRequest,
  BlogPostWriter,
  BlogTopicRequest,
  BlogTopicSuggester,
  DraftError,
  LlmClient,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { languageNames } from '../drafting/language.ts';
import {
  factsBlock,
  headings,
  linkablePages,
  links,
  retry,
  reviewText,
  suggestTopics,
  topicPrefix,
  type BodyLength,
} from './blog-writers.ts';

// The free resources' AI writers: printable checklists, templates and guides teachers search
// for, each pointing to the TeacherHubPro tool that does the job faster. They only draft; a super
// admin reads, edits and publishes.

export const resourceTopicSystemPrompt = `You are the content strategist of TeacherHubPro, an AI workspace for teachers, schools and homeschool families. You suggest free printable resources teachers really search for: checklists, templates, planners, organizers, family letters, rubrics and short guides, so the pages bring them to the website.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Each resource must be useful printed on paper the same day: a page a teacher fills in, follows or hands out. Write titles the way a teacher would search, such as "Weekly lesson plan template" or "Parent conference checklist".
3. Each resource must connect to something TeacherHubPro really does, from the facts. Never invent features or prices.
4. Never repeat a title the site already has.`;

export class ResourceTopicAgent implements BlogTopicSuggester {
  constructor(private readonly llm: LlmClient) {}

  suggest(request: BlogTopicRequest): Promise<Result<readonly BlogTopic[], DraftError>> {
    const stablePrefix = `${topicPrefix}${factsBlock(request.facts)}`;
    return suggestTopics(this.llm, resourceTopicSystemPrompt, stablePrefix, request);
  }
}

export const resourceWriterSystemPrompt = `You write free printable resources for the TeacherHubPro website. TeacherHubPro is an AI workspace for teachers, schools and homeschool families. Each resource is a page a teacher prints and uses the same day, with a short note on how TeacherHubPro does the same job faster.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. The body is Markdown, about 300 to 1,000 words, in this order: a short introduction (who it is for and when to use it, no heading); the resource itself under one or more "## " headings; then a "## " heading on how to use it, with tips. No title heading in the body.
3. Make the resource itself ready to print: checklist items starting with "- ☐ ", tables with "|" columns, and runs of underscores (________) as lines to fill in.
4. Never invent facts: no statistics, studies, quotes, prices or features that are not in the facts. When you mention TeacherHubPro, say only what the facts say it does.
5. Link at least once, at most 3 times, only to the TeacherHubPro pages listed, as Markdown links, choosing the page that does the job. Never link to other websites.
6. The description is 50 to 160 characters, written for search results, and says the resource is free and printable.
7. Students are minors: never use real student names or personal details; leave lines blank for names.`;

const resourceLength: BodyLength = {
  min: 1200,
  max: 9000,
  ask: 'Write about 300 to 1,000 words: an introduction, the resource and how to use it.',
};

const writerPrefix = `Reply with JSON in this shape:
{ "title": string, "description": string, "body": string }
${linkablePages}

`;

/** Something to fill in or tick on paper: checklist boxes, a table, or lines to write on. */
const printable = /(^\s*(?:[-*]\s*)?☐)|(^\s*\|.*\|)|(_{4,})/mu;

/** The resource checked for what makes it printable and useful; or what is missing. */
function reviewResource(text: BlogDraftText): Result<BlogDraftText, string> {
  if (headings(text.body) < 2) {
    return err('Put the resource under a "## " heading and how to use it under another.');
  }
  if (!printable.test(text.body)) {
    return err(
      'Make it printable: checklist items with "- ☐ ", a table, or ____ lines to fill in.',
    );
  }
  if (links(text.body) === 0) {
    return err('Link once to the TeacherHubPro page that does this job, from the pages listed.');
  }
  return { ok: true, value: text };
}

export class ResourceWriterAgent implements BlogPostWriter {
  constructor(private readonly llm: LlmClient) {}

  write(request: BlogPostRequest): Promise<Result<BlogDraftText, DraftError>> {
    const stablePrefix = `${writerPrefix}${factsBlock(request.facts)}`;
    return draftWithReview(this.llm, {
      system: resourceWriterSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe resource:\n${JSON.stringify(request.topic)}`,
      stablePrefix,
      maxTokens: 5000,
      review: (reply) => {
        const text = reviewText(reply, request.language, request.facts, resourceLength);
        return text.ok ? reviewResource(text.value) : text;
      },
      retry,
    });
  }
}
