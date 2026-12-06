import { blogSection, type BlogPost } from '../blog/blog.ts';
import type { BlogPostId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { err, ok, type Result } from '../shared/result.ts';
import type { SearchRow } from './seo.ts';
import { snippetLength, type SiteIssue } from './site-audit.ts';

// The SEO agent: once a week, after the site audit, the assistant drafts better search titles
// and descriptions for blog posts and free resources that need them. A super admin uses or
// dismisses each draft; nothing on the site changes on its own.

/** The worker job behind the weekly run and the Suggest fixes now button. */
export const snippetFixJobKind = 'seo.suggest';

/** Posts drafted for in one run, at most. */
export const maxSnippetCandidates = 10;

/** About what a run costs at most, in millionths of a dollar (twice the usual). */
export const snippetFixEstimateMicros = 50_000;

/** A post decided on (used or dismissed) is left alone this long. */
export const snippetFixCooldownDays = 30;

/** "Many views, few clicks": seen this often in 28 days... */
export const lowClicksMinImpressions = 50;
/** ...clicked by fewer than this share of searchers... */
export const lowClicksMaxRate = 0.02;
/** ...while showing on the first two pages of results. */
export const lowClicksMaxPosition = 20;

/** Why a post's search title or description needs work. */
export const snippetReasons = [
  'title_short',
  'title_long',
  'description_missing',
  'description_short',
  'description_long',
  'low_clicks',
] as const;
export type SnippetReason = (typeof snippetReasons)[number];

/** The audit's findings that a new title or description can fix. */
const auditReasons: Readonly<Partial<Record<SiteIssue['issue'], SnippetReason>>> = {
  short_title: 'title_short',
  long_title: 'title_long',
  missing_description: 'description_missing',
  short_description: 'description_short',
  long_description: 'description_long',
};

/** A published language version of a post that needs a better search title or description. */
export interface SnippetCandidate {
  readonly postId: BlogPostId;
  readonly locale: Language;
  /** The page's path, e.g. /es/blog/planificar-la-semana. */
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The start of the post, so the draft says only what the post says. */
  readonly excerpt: string;
  readonly reasons: readonly SnippetReason[];
  /** Google's numbers for the page over the last 28 days, when it has any. */
  readonly search: {
    readonly impressions: number;
    readonly clicks: number;
    readonly position: number | null;
  } | null;
}

/** A post version already waiting for a decision or decided on lately. */
export interface SnippetHold {
  readonly postId: BlogPostId;
  readonly locale: Language;
}

const excerptWords = 150;

/** About the first 150 words of a Markdown body, as plain text. */
export function postExcerpt(body: string): string {
  const plain = body
    .replace(/!\[[^\]]*\]\([^)]*\)/gu, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
    .replace(/[#*_>`]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  const words = plain.split(' ');
  return words.length <= excerptWords ? plain : `${words.slice(0, excerptWords).join(' ')}…`;
}

const pathOf = (url: string): string => {
  try {
    return new URL(url).pathname.replace(/\/+$/u, '');
  } catch {
    return url.replace(/\/+$/u, '');
  }
};

/**
 * The post versions to draft for, at most `maxSnippetCandidates`: those the audit flagged first,
 * then pages Google shows often but few click (most seen first). Versions on hold are left out.
 */
export function pickSnippetCandidates(input: {
  readonly posts: readonly BlogPost[];
  readonly auditIssues: readonly SiteIssue[];
  readonly googlePages: readonly SearchRow[];
  readonly holds: readonly SnippetHold[];
}): SnippetCandidate[] {
  const flagged = new Map<string, SnippetReason[]>();
  for (const { issue, urls } of input.auditIssues) {
    const reason = auditReasons[issue];
    if (reason === undefined) continue;
    for (const url of urls) flagged.set(pathOf(url), [...(flagged.get(pathOf(url)) ?? []), reason]);
  }
  const google = new Map(input.googlePages.map((row) => [pathOf(row.key), row]));
  const held = new Set(input.holds.map((h) => `${h.postId}/${h.locale}`));
  const candidates: SnippetCandidate[] = [];
  for (const post of input.posts) {
    for (const version of post.translations) {
      if (version.status !== 'published' || held.has(`${post.id}/${version.locale}`)) continue;
      const path = `/${version.locale}/${blogSection(post.kind)}/${version.slug}`;
      const row = google.get(path);
      const lowClicks =
        row !== undefined &&
        row.impressions >= lowClicksMinImpressions &&
        row.clicks / row.impressions < lowClicksMaxRate &&
        row.position !== null &&
        row.position <= lowClicksMaxPosition;
      const reasons = [
        ...(flagged.get(path) ?? []),
        ...(lowClicks ? (['low_clicks'] as const) : []),
      ];
      if (reasons.length === 0) continue;
      candidates.push({
        postId: post.id,
        locale: version.locale,
        path,
        title: version.title,
        description: version.description,
        excerpt: postExcerpt(version.body),
        reasons,
        search:
          row === undefined
            ? null
            : { impressions: row.impressions, clicks: row.clicks, position: row.position },
      });
    }
  }
  const auditFirst = (c: SnippetCandidate) => (c.reasons.some((r) => r !== 'low_clicks') ? 0 : 1);
  return candidates
    .sort(
      (a, b) =>
        auditFirst(a) - auditFirst(b) ||
        (b.search?.impressions ?? 0) - (a.search?.impressions ?? 0),
    )
    .slice(0, maxSnippetCandidates);
}

/** A drafted title and description that fit what search results show in full; or why not. */
export function checkSnippet(
  draft: { readonly title: string; readonly description: string },
  locale: Language,
): Result<{ readonly title: string; readonly description: string }, string> {
  const title = draft.title.trim();
  const description = draft.description.trim();
  const titleProblem = snippetLength('title', title, locale);
  if (titleProblem !== null) {
    return err(
      locale === 'zh'
        ? 'Keep the title between 15 and 30 characters.'
        : 'Keep the title between 30 and 60 characters.',
    );
  }
  if (snippetLength('description', description, locale) !== null) {
    return err(
      locale === 'zh'
        ? 'Keep the description between 35 and 80 characters.'
        : 'Keep the description between 70 and 160 characters.',
    );
  }
  return ok({ title, description });
}

export const snippetFixStatuses = ['pending', 'applied', 'dismissed'] as const;
export type SnippetFixStatus = (typeof snippetFixStatuses)[number];

/** A drafted search title and description for one post version, waiting for a super admin. */
export interface SnippetFix {
  readonly id: string;
  readonly postId: BlogPostId;
  readonly locale: Language;
  readonly path: string;
  readonly currentTitle: string;
  readonly currentDescription: string;
  readonly title: string;
  readonly description: string;
  /** One line on why this should do better, in the post's language. */
  readonly why: string;
  readonly reasons: readonly SnippetReason[];
  readonly status: SnippetFixStatus;
  readonly createdAt: Date;
  readonly decidedAt: Date | null;
}
