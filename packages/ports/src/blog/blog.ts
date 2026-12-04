import type {
  BlogCategory,
  BlogKind,
  BlogPlan,
  BlogPost,
  BlogPostId,
  Language,
  LocalDate,
} from '@thp/domain';

export interface PublishedPostQuery {
  readonly locale: Language;
  /** Articles for the blog, or free resources. */
  readonly kind: BlogKind;
  readonly category?: BlogCategory;
  readonly limit: number;
}

/**
 * The blog's posts with every language version. Writes and drafts are for super admins only
 * (the use cases check); the public reads see published versions only.
 */
export interface BlogPostRepository {
  /** Saves the post and replaces its language versions with the ones given. */
  save(post: BlogPost): Promise<void>;
  findById(id: BlogPostId): Promise<BlogPost | null>;
  /** The post whose version in this language is published at this address. */
  findPublished(locale: Language, slug: string): Promise<BlogPost | null>;
  /** Posts with a published version in the language, newest publication first. */
  listPublished(query: PublishedPostQuery): Promise<readonly BlogPost[]>;
  /** Every post, newest first, drafts included. */
  listAll(): Promise<readonly BlogPost[]>;
  /** Whether another post already uses this address in this language. */
  slugInUse(locale: Language, slug: string, except: BlogPostId | null): Promise<boolean>;
  delete(id: BlogPostId): Promise<void>;
}

/** The content plan, with the last day the assistant filled the week of drafts. */
export interface StoredBlogPlan extends BlogPlan {
  readonly lastFilledDay: LocalDate | null;
  /** A super admin asked for drafts now ("Write drafts now"), not waiting for the next day. */
  readonly fillRequested: boolean;
}

/** The blog's one content plan; the default plan until a super admin saves one. */
export interface BlogPlanRepository {
  get(): Promise<StoredBlogPlan>;
  save(plan: BlogPlan): Promise<void>;
  /** Asks the assistant to fill the week now. */
  requestFill(): Promise<void>;
  /**
   * Takes today's filling, atomically, so two workers never both fill: true when the day has not
   * been filled yet or a fill was asked for (the request is then cleared), false otherwise.
   */
  claimFill(day: LocalDate): Promise<boolean>;
}
