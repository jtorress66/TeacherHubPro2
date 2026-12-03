import type { BlogPost, BlogPostId, Language } from '@thp/domain';
import type { BlogPostRepository, PublishedPostQuery } from '@thp/ports';

const publishedIn = (post: BlogPost, locale: Language) =>
  post.translations.find((t) => t.locale === locale && t.status === 'published');

export class InMemoryBlogPostRepository implements BlogPostRepository {
  private readonly posts = new Map<BlogPostId, BlogPost>();

  save(post: BlogPost) {
    this.posts.set(post.id, post);
    return Promise.resolve();
  }

  findById(id: BlogPostId) {
    return Promise.resolve(this.posts.get(id) ?? null);
  }

  findPublished(locale: Language, slug: string) {
    return Promise.resolve(
      [...this.posts.values()].find((post) => publishedIn(post, locale)?.slug === slug) ?? null,
    );
  }

  listPublished(query: PublishedPostQuery) {
    const time = (post: BlogPost) => publishedIn(post, query.locale)?.publishedAt?.getTime() ?? 0;
    return Promise.resolve(
      [...this.posts.values()]
        .filter((post) => publishedIn(post, query.locale) !== undefined)
        .filter((post) => query.category === undefined || post.category === query.category)
        .sort((a, b) => time(b) - time(a))
        .slice(0, query.limit),
    );
  }

  listAll() {
    return Promise.resolve(
      [...this.posts.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    );
  }

  slugInUse(locale: Language, slug: string, except: BlogPostId | null) {
    return Promise.resolve(
      [...this.posts.values()].some(
        (post) =>
          post.id !== except &&
          post.translations.some((t) => t.locale === locale && t.slug === slug),
      ),
    );
  }

  delete(id: BlogPostId) {
    this.posts.delete(id);
    return Promise.resolve();
  }
}
