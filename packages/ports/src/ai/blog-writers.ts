import type { BlogDraftText, BlogTopic, ChatFacts, Language, Result } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

export interface BlogTopicRequest {
  readonly language: Language;
  /** Titles already on the blog, so it does not suggest them again. */
  readonly existingTitles: readonly string[];
  /** What website visitors asked Chat with Ed recently, contact details removed. */
  readonly visitorQuestions: readonly string[];
  readonly facts: ChatFacts;
}

/** Suggests 3 to 5 blog topics teachers search for, grounded in what the product really does. */
export interface BlogTopicSuggester {
  suggest(request: BlogTopicRequest): Promise<Result<readonly BlogTopic[], DraftError>>;
}

export interface BlogPostRequest {
  readonly language: Language;
  readonly topic: BlogTopic;
  readonly facts: ChatFacts;
}

/** Drafts a whole post on a topic: title, description and Markdown article. */
export interface BlogPostWriter {
  write(request: BlogPostRequest): Promise<Result<BlogDraftText, DraftError>>;
}

export interface BlogTranslationRequest {
  readonly from: Language;
  readonly to: Language;
  readonly text: BlogDraftText;
}

/** Translates a post for readers of another language, keeping its headings and links. */
export interface BlogTranslator {
  translate(request: BlogTranslationRequest): Promise<Result<BlogDraftText, DraftError>>;
}
