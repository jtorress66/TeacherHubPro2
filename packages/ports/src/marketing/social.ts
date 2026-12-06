import type {
  BlogPostId,
  ChatFacts,
  LocalDate,
  Result,
  SocialChannel,
  SocialLocale,
  SocialPost,
  SocialSource,
} from '@thp/domain';
import type { DraftError } from '../ai/lesson-plan-drafter.ts';

/** The weekly social post drafts; read and changed only by super admins (the use cases check). */
export interface SocialPostRepository {
  saveAll(posts: readonly SocialPost[]): Promise<void>;
  findById(id: string): Promise<SocialPost | null>;
  /** Newest week first; within a week, by channel then language. */
  listRecent(limit: number): Promise<readonly SocialPost[]>;
  /** Blog posts an earlier week already shared. */
  sharedPostIds(): Promise<readonly BlogPostId[]>;
  /** The Monday of the week the last weekly run drafted for, or null before the first. */
  lastRunWeek(): Promise<LocalDate | null>;
  markRun(week: LocalDate): Promise<void>;
}

export interface SocialDraft {
  readonly postId: BlogPostId;
  readonly locale: SocialLocale;
  readonly channel: SocialChannel;
  readonly text: string;
}

/**
 * Drafts a LinkedIn post and a YouTube community post for each post version given, in its own
 * language, saying only what the post says. Drafts that do not fit are left out.
 */
export interface SocialWriter {
  write(request: {
    readonly sources: readonly SocialSource[];
    readonly facts: ChatFacts;
  }): Promise<Result<readonly SocialDraft[], DraftError>>;
}
