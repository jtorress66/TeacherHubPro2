import type { GenerationId, SchoolId, UserId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';

// "Add sources (optional)": on a teacher's request, the assistant looks up trusted websites that
// support a piece of content and lists them under it. Only the topic and the content's facts are
// searched, only on approved sites; never anything about students.

/**
 * The sites a search may use: government science and history agencies, museums, encyclopedias
 * and well-known education sites, safe for children. Subdomains count (climate.nasa.gov).
 */
export const trustedSourceDomains = [
  'nasa.gov',
  'noaa.gov',
  'usgs.gov',
  'nih.gov',
  'cdc.gov',
  'loc.gov',
  'archives.gov',
  'nps.gov',
  'si.edu',
  'britannica.com',
  'khanacademy.org',
  'pbs.org',
  'pbslearningmedia.org',
  'nationalgeographic.com',
  'nationalgeographic.org',
  'ck12.org',
  'merriam-webster.com',
  'rae.es',
  'who.int',
  'unesco.org',
  'un.org',
  'amnh.org',
  'nature.com',
  'oercommons.org',
] as const;

export interface Source {
  readonly url: string;
  readonly title: string;
  /** The approved site it belongs to, e.g. britannica.com. */
  readonly site: string;
}

/** The approved site a link belongs to, or null when it is not on an approved site over https. */
function trustedSiteOf(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  return trustedSourceDomains.find((d) => host === d || host.endsWith(`.${d}`)) ?? null;
}

export const isTrustedSourceUrl = (url: string): boolean => trustedSiteOf(url) !== null;

/** At most this many sources are listed. */
export const maxSources = 6;

/** The links found, kept once each when on an approved site; at most `maxSources`. */
export function trustedSources(
  found: readonly { readonly url: string; readonly title: string }[],
): Source[] {
  const kept: Source[] = [];
  for (const { url, title } of found) {
    const site = trustedSiteOf(url);
    if (site === null || kept.some((s) => s.url === url)) continue;
    kept.push({ url, title: title.trim() === '' ? site : title.trim().slice(0, 200), site });
    if (kept.length === maxSources) break;
  }
  return kept;
}

/** Fresh searches a teacher may ask for each month; sources found before for the topic are free. */
export const sourcesMonthlyAllowance = 20;

export const sourcesLeftThisMonth = (freshThisMonth: number): number =>
  Math.max(sourcesMonthlyAllowance - freshThisMonth, 0);

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();

/** The same topic, kind, subject, grade and language share their sources. */
export const sourceCacheKey = (request: {
  readonly topic: string;
  readonly type: string;
  readonly subject: string;
  readonly grade: string;
  readonly language: Language;
}): string =>
  [request.language, request.subject, request.grade, request.type, fold(request.topic)].join('|');

export const generationSourceStatuses = ['finding', 'found', 'failed'] as const;
export type GenerationSourceStatus = (typeof generationSourceStatuses)[number];

/** The sources asked for one piece of content. */
export interface GenerationSources {
  readonly generationId: GenerationId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  readonly status: GenerationSourceStatus;
  readonly sources: readonly Source[];
  /** Statements the search could not confirm; only from a fresh search. */
  readonly unconfirmed: readonly string[];
  /** A fresh search (it counts against the month); false when found before for the topic. */
  readonly fresh: boolean;
  readonly createdAt: Date;
}

export const sourcesJobKind = 'assistant.sources';
/** A search still running after this long was cut off; it may be asked again. */
export const sourcesFindingTimeoutMs = 15 * 60 * 1000;
/** Searches one request may run. */
export const maxSourceSearches = 2;
