import type { Language } from '../shared/language.ts';
import { languages } from '../shared/language.ts';
import type { BlogCategory, BlogKind } from './blog.ts';

// The blog's AI help: it suggests topics, drafts a post and translates one. Everything it
// writes is a draft a super admin reads and publishes; it never publishes anything itself.

export const blogJobKinds = {
  topics: 'blog.topics',
  draft: 'blog.draft',
  translate: 'blog.translate',
  /** The content plan's assistant: a topic, a draft and its translations in one go. */
  auto: 'blog.auto',
  /** The same for a free resource. */
  autoResource: 'blog.resource',
} as const;

/** The assistant's job for each kind of post. */
export const autoPostJobKind: Readonly<Record<BlogKind, string>> = {
  article: blogJobKinds.auto,
  resource: blogJobKinds.autoResource,
};

/** A topic the AI suggests: a working title, the angle it takes, and its category. */
export interface BlogTopic {
  readonly title: string;
  readonly angle: string;
  readonly category: BlogCategory;
}

export const blogTopicCount = { min: 3, max: 5 } as const;

/** A drafted or translated version: what the writer reads, edits and publishes. */
export interface BlogDraftText {
  readonly title: string;
  readonly description: string;
  readonly body: string;
}

/**
 * About what each job costs at most, in millionths of a dollar: twice the usual, so a job only
 * starts when the month's budget can surely pay for it.
 */
export function blogAiEstimateMicros(
  job:
    | { readonly kind: 'topics' }
    | { readonly kind: 'draft' }
    | { readonly kind: 'translate'; readonly languages: number },
): number {
  if (job.kind === 'topics') return 30_000;
  if (job.kind === 'draft') return 150_000;
  return 100_000 * job.languages;
}

/**
 * The public pages a drafted post may link to (after the language). The web app's tests check
 * each one exists.
 */
export const blogLinkablePaths = [
  '',
  '/features',
  '/ai',
  '/demo',
  '/try',
  '/pricing',
  '/integrations',
  '/enterprise',
  '/free-tools',
  '/free-tools/grade-calculator',
  '/free-tools/group-maker',
  '/free-tools/rubric-maker',
  '/blog',
  '/resources',
  '/contact',
  '/signup',
] as const;

/**
 * A site link as it must appear in a post in `locale`: one of the linkable pages, moved to that
 * language; null for anything else (other sites, made-up pages, the app).
 */
export function siteLinkFor(href: string, locale: Language): string | null {
  // A full address of the site itself counts as its path.
  const path = href.replace(/^https:\/\/(www\.)?teacherhubpro\.com(?=\/)/u, '');
  const match = /^\/([a-z]{2})(\/.*)?$/u.exec(path);
  if (match === null) return null;
  const [, language, page = ''] = match;
  if (!languages.some((l) => l === language)) return null;
  const known = blogLinkablePaths.some((p) => p === page);
  return known ? `/${locale}${page}` : null;
}
