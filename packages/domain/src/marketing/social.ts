import { blogSection, type BlogPost } from '../blog/blog.ts';
import type { BlogPostId } from '../shared/ids.ts';
import { businessTimeZone } from '../business/business.ts';
import { addDays, instantIn, localDateIn, type LocalDate } from '../shared/local-date.ts';
import { err, ok, type Result } from '../shared/result.ts';

// Weekly social posts: every Monday the assistant drafts a LinkedIn post and a YouTube community
// post about the week's new blog posts, in English and Spanish. The founder copies each one to
// the network (they do not allow small companies to post automatically) and marks it posted.

export const socialChannels = ['linkedin', 'youtube'] as const;
export type SocialChannel = (typeof socialChannels)[number];

/** The languages the posts are drafted in: the founder's audiences. */
export const socialLocales = ['en', 'es'] as const;
export type SocialLocale = (typeof socialLocales)[number];

export const socialPostStatuses = ['pending', 'posted', 'dismissed'] as const;
export type SocialPostStatus = (typeof socialPostStatuses)[number];

export interface SocialPost {
  readonly id: string;
  /** The Monday of the week it was drafted for. */
  readonly week: LocalDate;
  readonly channel: SocialChannel;
  readonly locale: SocialLocale;
  readonly postId: BlogPostId;
  /** The blog post's address on the site, e.g. /es/blog/planificar-la-semana. */
  readonly path: string;
  /** The post's text, without the link (the page adds it). */
  readonly text: string;
  readonly status: SocialPostStatus;
  readonly createdAt: Date;
  readonly decidedAt: Date | null;
}

/** A blog post version the week's social posts may talk about. */
export interface SocialSource {
  readonly postId: BlogPostId;
  readonly locale: SocialLocale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The start of the post, so the drafts say only what it says. */
  readonly excerpt: string;
}

export const socialJobKind = 'marketing.social';
/** What one week's drafts may cost at most, in millionths of a dollar (about 4 cents). */
export const socialEstimateMicros = 40_000;
/** The hour on Monday (Puerto Rico time) the week's drafts are written. */
export const socialHour = 8;
const maxSources = 3;
const excerptLength = 600;
const freshDays = 7;

/** The Monday of the week an instant falls in, by the owner's clock. */
export function socialWeekOf(now: Date, timeZone: string = businessTimeZone): LocalDate {
  const today = localDateIn(now, timeZone);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(today, -((weekday + 6) % 7));
}

/** True from Monday at `socialHour` until this week has had its run. */
export function socialRunIsDue(
  now: Date,
  lastRunWeek: LocalDate | null,
  timeZone: string = businessTimeZone,
): boolean {
  const week = socialWeekOf(now, timeZone);
  if (lastRunWeek === week) return false;
  return now.getTime() >= instantIn(week, socialHour, 0, timeZone).getTime();
}

const isSocialLocale = (locale: string): locale is SocialLocale =>
  (socialLocales as readonly string[]).includes(locale);

/**
 * The post versions to share this week: English and Spanish versions published in the last 7
 * days (at most 3 posts, newest first); when there are none, the newest post not shared yet, so
 * there is something to post every week.
 */
export function pickSocialSources(input: {
  readonly posts: readonly BlogPost[];
  readonly now: Date;
  /** Posts already shared in an earlier week. */
  readonly used: readonly BlogPostId[];
}): SocialSource[] {
  const since = input.now.getTime() - freshDays * 24 * 60 * 60 * 1000;
  const published = input.posts
    .map((post) => ({
      post,
      versions: post.translations.filter(
        (t) => t.status === 'published' && t.publishedAt !== null && isSocialLocale(t.locale),
      ),
    }))
    .filter(({ versions }) => versions.length > 0)
    .map((entry) => ({
      ...entry,
      latest: Math.max(...entry.versions.map((t) => t.publishedAt?.getTime() ?? 0)),
    }))
    .sort((a, b) => b.latest - a.latest);
  const fresh = published.filter((entry) => entry.latest >= since).slice(0, maxSources);
  const chosen =
    fresh.length > 0
      ? fresh
      : published.filter((entry) => !input.used.includes(entry.post.id)).slice(0, 1);
  return chosen.flatMap(({ post, versions }) =>
    versions.flatMap((t) =>
      isSocialLocale(t.locale)
        ? [
            {
              postId: post.id,
              locale: t.locale,
              path: `/${t.locale}/${blogSection(post.kind)}/${t.slug}`,
              title: t.title,
              description: t.description,
              excerpt: t.body.slice(0, excerptLength),
            },
          ]
        : [],
    ),
  );
}

const lengths: Readonly<Record<SocialChannel, { readonly min: number; readonly max: number }>> = {
  linkedin: { min: 150, max: 1300 },
  youtube: { min: 80, max: 500 },
};

const linkPattern = /https?:\/\/|www\./iu;

/** A draft's text fits its network, and has no link (the page adds the post's own). */
export function checkSocialText(channel: SocialChannel, text: string): Result<string, string> {
  const trimmed = text.trim();
  const { min, max } = lengths[channel];
  if (trimmed.length < min || trimmed.length > max) {
    return err(`Keep the ${channel} post between ${String(min)} and ${String(max)} characters.`);
  }
  if (linkPattern.test(trimmed)) return err('Leave out links; the post’s link is added for you.');
  return ok(trimmed);
}
