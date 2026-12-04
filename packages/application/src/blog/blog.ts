import {
  invalid,
  isBlogCategory,
  isBlogKind,
  maxBlogTitleLength,
  ok,
  publishProblems,
  slugify,
  validateBlogTranslation,
  validateImageCredit,
  validatePictureFile,
  type BlogCategory,
  type BlogKind,
  type BlogPost,
  type BlogPostId,
  type BlogText,
  type BlogTranslation,
  type Language,
  type Result,
  type User,
} from '@thp/domain';
import type {
  BlogPostRepository,
  Clock,
  FileStore,
  IdGenerator,
  PictureCleaner,
  StoredFile,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { fail, type UseCaseError } from '../errors.ts';

interface BlogDeps {
  readonly blogPosts: BlogPostRepository;
  readonly clock: Clock;
}

const findPost = async (
  posts: BlogPostRepository,
  id: BlogPostId,
): Promise<Result<BlogPost, UseCaseError>> => {
  const post = await posts.findById(id);
  return post === null ? fail('not_found') : ok(post);
};

/** The slug, or the first of slug-2, slug-3 ... no other post uses in that language. */
export async function freeSlug(
  posts: BlogPostRepository,
  locale: Language,
  slug: string,
  except: BlogPostId | null,
): Promise<string> {
  let candidate = slug;
  for (let n = 2; await posts.slugInUse(locale, candidate, except); n++) {
    candidate = `${slug}-${String(n)}`;
  }
  return candidate;
}

/** Starts a post or free resource: a draft in one language, its address made from the title. */
export class CreateBlogPost {
  constructor(private readonly deps: BlogDeps & { readonly ids: IdGenerator }) {}

  async execute(input: {
    actor: User;
    kind: string;
    category: string;
    locale: Language;
    title: string;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if (!isBlogKind(input.kind)) return invalid('kind', 'not_allowed');
    if (!isBlogCategory(input.category)) return invalid('category', 'not_allowed');
    const title = input.title.trim();
    if (title === '') return invalid('title', 'required');
    if (title.length > maxBlogTitleLength) return invalid('title', 'too_long');
    const id = this.deps.ids.next() as BlogPostId;
    const fallback = `post-${id
      .toLowerCase()
      .replace(/[^a-z0-9]/gu, '')
      .slice(-8)}`;
    const slug = await freeSlug(
      this.deps.blogPosts,
      input.locale,
      slugify(title) || fallback,
      null,
    );
    const now = this.deps.clock.now();
    const post: BlogPost = {
      id,
      kind: input.kind,
      category: input.category,
      coverKey: null,
      imageCredit: '',
      author: input.actor.name,
      createdAt: now,
      origin: 'editor',
      scheduledFor: null,
      translations: [
        {
          locale: input.locale,
          slug,
          title,
          description: '',
          body: '',
          coverAlt: '',
          status: 'draft',
          publishedAt: null,
          updatedAt: now,
        },
      ],
    };
    await this.deps.blogPosts.save(post);
    return ok(post);
  }
}

/**
 * Saves one language version (adding it when new), the post's category and, when given, its
 * cover photo's credit. A published version stays published, so a fix goes live at once.
 */
export class SaveBlogPost {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
    category: string;
    /** Left as it was when not given. */
    imageCredit?: string;
    text: BlogText;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await findPost(this.deps.blogPosts, input.postId);
    if (!post.ok) return post;
    if (!isBlogCategory(input.category)) return invalid('category', 'not_allowed');
    const credit = validateImageCredit(input.imageCredit ?? post.value.imageCredit);
    if (!credit.ok) return credit;
    const text = validateBlogTranslation(input.text);
    if (!text.ok) return text;
    if (await this.deps.blogPosts.slugInUse(text.value.locale, text.value.slug, post.value.id)) {
      return invalid('slug', 'duplicate');
    }
    const current = post.value.translations.find((t) => t.locale === text.value.locale);
    const translation: BlogTranslation = {
      ...text.value,
      status: current?.status ?? 'draft',
      publishedAt: current?.publishedAt ?? null,
      updatedAt: this.deps.clock.now(),
    };
    const saved: BlogPost = {
      ...post.value,
      category: input.category,
      imageCredit: credit.value,
      translations: [
        ...post.value.translations.filter((t) => t.locale !== translation.locale),
        translation,
      ],
    };
    await this.deps.blogPosts.save(saved);
    return ok(saved);
  }
}

/** Publishes a finished language version (dated the first time) or takes it back to draft. */
export class SetBlogPublished {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
    locale: Language;
    published: boolean;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await findPost(this.deps.blogPosts, input.postId);
    if (!post.ok) return post;
    const current = post.value.translations.find((t) => t.locale === input.locale);
    if (current === undefined) return fail('not_found');
    if (input.published) {
      const [problem] = publishProblems(current, { hasCover: post.value.coverKey !== null });
      if (problem !== undefined)
        return invalid(problem, problem === 'coverAlt' ? 'required' : 'too_short');
    }
    const now = this.deps.clock.now();
    const changed: BlogTranslation = {
      ...current,
      status: input.published ? 'published' : 'draft',
      publishedAt: current.publishedAt ?? (input.published ? now : null),
      updatedAt: now,
    };
    const saved: BlogPost = {
      ...post.value,
      translations: post.value.translations.map((t) => (t.locale === input.locale ? changed : t)),
    };
    await this.deps.blogPosts.save(saved);
    return ok(saved);
  }
}

/**
 * The post's cover: PNG, JPEG, WebP or GIF up to 2 MB, with its camera details and location
 * removed. It replaces the one before.
 */
export class UploadBlogCover {
  constructor(
    private readonly deps: BlogDeps & {
      readonly files: FileStore;
      readonly pictureCleaner: PictureCleaner;
      readonly ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
    bytes: Uint8Array;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await findPost(this.deps.blogPosts, input.postId);
    if (!post.ok) return post;
    const type = validatePictureFile(input.bytes);
    if (!type.ok) return type;
    const cleaned = await this.deps.pictureCleaner.clean(input.bytes, type.value);
    if (!cleaned.ok) return invalid('picture', 'invalid_format');
    const key = `blog/${post.value.id}/${this.deps.ids.next()}`;
    const stored = await this.deps.files.put(key, {
      bytes: cleaned.value,
      contentType: type.value,
    });
    if (!stored.ok) return fail('storage_unavailable');
    const saved = { ...post.value, coverKey: key };
    await this.deps.blogPosts.save(saved);
    if (post.value.coverKey !== null) await this.deps.files.delete(post.value.coverKey);
    return ok(saved);
  }
}

/**
 * Takes the cover photo off a post, with its description and credit, so the branded cover is
 * used again.
 */
export class RemoveBlogCover {
  constructor(private readonly deps: BlogDeps & { readonly files: FileStore }) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await findPost(this.deps.blogPosts, input.postId);
    if (!post.ok) return post;
    const photo = post.value.coverKey;
    if (photo === null) return post;
    const saved: BlogPost = {
      ...post.value,
      coverKey: null,
      imageCredit: '',
      translations: post.value.translations.map((t) => ({ ...t, coverAlt: '' })),
    };
    await this.deps.blogPosts.save(saved);
    await this.deps.files.delete(photo);
    return ok(saved);
  }
}

export class DeleteBlogPost {
  constructor(private readonly deps: BlogDeps & { readonly files: FileStore }) {}

  async execute(input: { actor: User; postId: BlogPostId }): Promise<Result<true, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await findPost(this.deps.blogPosts, input.postId);
    if (!post.ok) return post;
    await this.deps.blogPosts.delete(post.value.id);
    if (post.value.coverKey !== null) await this.deps.files.delete(post.value.coverKey);
    return ok(true);
  }
}

export class ListBlogPostsForEditors {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: { actor: User }): Promise<Result<readonly BlogPost[], UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    return ok(await this.deps.blogPosts.listAll());
  }
}

export class GetBlogPostForEditor {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    return findPost(this.deps.blogPosts, input.postId);
  }
}

/** A post as a reader sees it in one language. */
export interface PublishedPostItem {
  readonly post: BlogPost;
  readonly translation: BlogTranslation;
}

const inLanguage = (post: BlogPost, locale: Language): PublishedPostItem | null => {
  const translation = post.translations.find(
    (t) => t.locale === locale && t.status === 'published',
  );
  return translation === undefined ? null : { post, translation };
};

export const maxListedBlogPosts = 60;

export class ListPublishedPosts {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    locale: Language;
    /** Articles unless asked for free resources. */
    kind?: BlogKind;
    category?: BlogCategory;
    limit?: number;
  }): Promise<Result<readonly PublishedPostItem[], UseCaseError>> {
    const posts = await this.deps.blogPosts.listPublished({
      locale: input.locale,
      kind: input.kind ?? 'article',
      ...(input.category === undefined ? {} : { category: input.category }),
      limit: input.limit ?? maxListedBlogPosts,
    });
    return ok(posts.flatMap((post) => inLanguage(post, input.locale) ?? []));
  }
}

export interface PublishedPostPage extends PublishedPostItem {
  /** The published language versions, for search engines' language links. */
  readonly alternates: readonly { readonly locale: Language; readonly slug: string }[];
  /** Up to three others of its kind in the language: the same category first, then the newest. */
  readonly related: readonly PublishedPostItem[];
}

export class GetPublishedPost {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    locale: Language;
    slug: string;
    /** Articles on the blog unless asked for a free resource; the other kind is not found. */
    kind?: BlogKind;
  }): Promise<Result<PublishedPostPage, UseCaseError>> {
    const kind = input.kind ?? 'article';
    const post = await this.deps.blogPosts.findPublished(input.locale, input.slug);
    const item = post?.kind === kind ? inLanguage(post, input.locale) : null;
    if (post === null || item === null) return fail('not_found');
    const [sameCategory, newest] = await Promise.all([
      this.deps.blogPosts.listPublished({
        locale: input.locale,
        kind,
        category: post.category,
        limit: 4,
      }),
      this.deps.blogPosts.listPublished({ locale: input.locale, kind, limit: 4 }),
    ]);
    const related = [...sameCategory, ...newest]
      .filter(
        (other, index, all) =>
          other.id !== post.id && all.findIndex((p) => p.id === other.id) === index,
      )
      .slice(0, 3)
      .flatMap((other) => inLanguage(other, input.locale) ?? []);
    return ok({
      ...item,
      alternates: post.translations
        .filter((t) => t.status === 'published')
        .map((t) => ({ locale: t.locale, slug: t.slug })),
      related,
    });
  }
}

/** A post's cover image: public once a version is published; super admins see it before. */
export class GetBlogCover {
  constructor(private readonly deps: BlogDeps & { readonly files: FileStore }) {}

  async execute(input: {
    postId: BlogPostId;
    actor: User | null;
  }): Promise<Result<StoredFile, UseCaseError>> {
    const post = await this.deps.blogPosts.findById(input.postId);
    if (post?.coverKey == null) return fail('not_found');
    const isPublic = post.translations.some((t) => t.status === 'published');
    const isEditor = input.actor !== null && requireSuperAdmin(input.actor).ok;
    if (!isPublic && !isEditor) return fail('not_found');
    const file = await this.deps.files.get(post.coverKey);
    return file.ok ? ok(file.value) : fail('not_found');
  }
}

/** What a post's branded cover shows in one language: its title and topic. */
export interface BrandedCoverText {
  readonly title: string;
  readonly category: BlogCategory;
}

/**
 * The text for the cover drawn when a post has no photo: public once that language version is
 * published; super admins see a draft's too.
 */
export class GetBrandedCover {
  constructor(private readonly deps: BlogDeps) {}

  async execute(input: {
    postId: BlogPostId;
    locale: Language;
    actor: User | null;
  }): Promise<Result<BrandedCoverText, UseCaseError>> {
    const post = await this.deps.blogPosts.findById(input.postId);
    const translation = post?.translations.find((t) => t.locale === input.locale);
    if (post == null || translation === undefined) return fail('not_found');
    const isEditor = input.actor !== null && requireSuperAdmin(input.actor).ok;
    if (translation.status !== 'published' && !isEditor) return fail('not_found');
    return ok({ title: translation.title, category: post.category });
  }
}
