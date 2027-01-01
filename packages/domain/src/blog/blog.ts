import type { BlogPostId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';

// The public blog: posts written by the TeacherHubPro team, each in one or more languages. A
// language version is a draft until a super admin publishes it; only published ones are public.

export const blogCategories = [
  'lesson-planning',
  'grading',
  'homeschooling',
  'families',
  'puerto-rico',
  'ai-classroom',
  'schools',
] as const;
export type BlogCategory = (typeof blogCategories)[number];

export const isBlogCategory = (value: unknown): value is BlogCategory =>
  blogCategories.some((category) => category === value);

/** An article on the blog, or a free resource (a printable checklist, template or guide). */
export const blogKinds = ['article', 'resource'] as const;
export type BlogKind = (typeof blogKinds)[number];

export const isBlogKind = (value: unknown): value is BlogKind =>
  blogKinds.some((kind) => kind === value);

const sections: Readonly<Record<BlogKind, string>> = { article: 'blog', resource: 'resources' };

/** The part of the site a kind of post lives in: /blog or /resources. */
export const blogSection = (kind: BlogKind): string => sections[kind];

export type BlogStatus = 'draft' | 'published';

/** What a writer types for one language version. */
export interface BlogText {
  readonly locale: Language;
  readonly slug: string;
  readonly title: string;
  /** For search results and link previews. */
  readonly description: string;
  /** Markdown: headings, lists, bold, italic and links. */
  readonly body: string;
  /** What the cover image shows, for screen readers; empty when there is no cover. */
  readonly coverAlt: string;
}

export interface BlogTranslation extends BlogText {
  readonly status: BlogStatus;
  /** When it first went public; kept when unpublished and published again. */
  readonly publishedAt: Date | null;
  readonly updatedAt: Date;
}

/** Who started a post: a super admin, or the assistant keeping the content plan's week ready. */
export type BlogOrigin = 'editor' | 'assistant';

export interface BlogPost {
  readonly id: BlogPostId;
  readonly kind: BlogKind;
  readonly category: BlogCategory;
  readonly origin: BlogOrigin;
  /** When an approved post goes out (its unpublished versions); null when not scheduled. */
  readonly scheduledFor: Date | null;
  /** The cover image's file key, or null. */
  readonly coverKey: string | null;
  /** Who made the cover photo, shown under it in every language (Markdown links); may be empty. */
  readonly imageCredit: string;
  /** Shown as the byline. */
  readonly author: string;
  readonly createdAt: Date;
  readonly translations: readonly BlogTranslation[];
}

export const maxBlogTitleLength = 120;
export const maxBlogDescriptionLength = 300;
export const maxImageCreditLength = 300;
const maxSlugLength = 80;
const minPublishDescription = 50;
const minPublishBody = 300;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** A title as a web address: lower case, accents dropped, whole words joined by dashes. */
export function slugify(title: string): string {
  const words = title
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter((word) => word !== '');
  let slug = '';
  for (const word of words) {
    const next = slug === '' ? word : `${slug}-${word}`;
    if (next.length > maxSlugLength) break;
    slug = next;
  }
  return slug;
}

/** A language version as typed, trimmed and checked. */
export function validateBlogTranslation(text: BlogText): Result<BlogText, ValidationError> {
  const title = text.title.trim();
  const slug = text.slug.trim();
  const description = text.description.trim();
  if (title === '') return invalid('title', 'required');
  if (title.length > maxBlogTitleLength) return invalid('title', 'too_long');
  if (!slugPattern.test(slug) || slug.length > maxSlugLength)
    return invalid('slug', 'invalid_format');
  if (description.length > maxBlogDescriptionLength) return invalid('description', 'too_long');
  return ok({
    locale: text.locale,
    slug,
    title,
    description,
    body: text.body.trim(),
    coverAlt: text.coverAlt.trim(),
  });
}

/** A cover photo's credit as typed, trimmed and checked. */
/** "Photo by", "Foto de", "Foto:"… at the start of a credit, in the seven languages. */
const photoPrefix =
  /^(?:photo\s+(?:by|courtesy of|de|par)|(?:foto|fotografía|fotografia)\s+(?:por|de|di|da|von|cortesía de)|(?:photo|foto|fotografía|fotografia)\s*[:：]|照片\s*[:：])\s*/iu;
/** "Image by", "Imagen por", "Bild von"… at the start of a credit, in the seven languages. */
const imagePrefix =
  /^(?:(?:image|picture)\s+(?:by|courtesy of|de|par)|(?:imagen|imagem)\s+(?:por|de|cortesía de)|bild\s+von|immagine\s+(?:di|da)|(?:image|picture|imagen|imagem|bild|immagine|credit|crédito|crédit|credito|bildnachweis)\s*[:：]|图片(?:来源)?\s*[:：])\s*/iu;
/** "from Pixabay", "en [Pixabay](…)", "auf Unsplash"…: the word before the photo site. */
const creditSource =
  /\s+(?:from|on|via|de|en|por|sur|von|auf|bei|di|da|su|no|na|来自)\s+(?=\[|pixabay|unsplash|pexels|wikimedia|freepik|canva)/giu;

/**
 * An image credit as typed, read as a photo or an image credit and the words every language
 * shares (the person and the photo site), so the page can say "Photo by" or "Imagen por" in the
 * reader's language. A credit without such words keeps its kind as null and is shown as typed.
 */
export function imageCreditParts(text: string): {
  readonly kind: 'photo' | 'image' | null;
  readonly credit: string;
} {
  const typed = text.trim();
  const kind = photoPrefix.test(typed) ? 'photo' : imagePrefix.test(typed) ? 'image' : null;
  if (kind === null) return { kind, credit: typed };
  const credit = typed
    .replace(kind === 'photo' ? photoPrefix : imagePrefix, '')
    .replace(creditSource, ' · ')
    .trim();
  return { kind, credit };
}

export function validateImageCredit(text: string): Result<string, ValidationError> {
  const credit = text.trim();
  if (credit.length > maxImageCreditLength) return invalid('imageCredit', 'too_long');
  return ok(credit);
}

/** What still stops a language version going public; empty when it may be published. */
export function publishProblems(
  translation: BlogText,
  post: { readonly hasCover: boolean },
): ('description' | 'body' | 'coverAlt')[] {
  const problems: ('description' | 'body' | 'coverAlt')[] = [];
  if (translation.description.length < minPublishDescription) problems.push('description');
  if (translation.body.length < minPublishBody) problems.push('body');
  if (post.hasCover && translation.coverAlt === '') problems.push('coverAlt');
  return problems;
}

/** Minutes to read: about 200 words a minute, or 400 characters for Chinese; at least one. */
export function readingMinutes(body: string, locale: Language): number {
  const amount =
    locale === 'zh'
      ? (body.match(/\p{Script=Han}/gu)?.length ?? 0) / 400
      : body.split(/\s+/u).filter((word) => word !== '').length / 200;
  return Math.max(1, Math.round(amount));
}
