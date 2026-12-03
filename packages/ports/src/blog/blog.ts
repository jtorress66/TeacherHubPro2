import type { BlogCategory, BlogPost, BlogPostId, Language } from '@thp/domain';

export interface PublishedPostQuery {
  readonly locale: Language;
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
