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
  // US government science, health and history
  'nasa.gov',
  'noaa.gov',
  'weather.gov',
  'usgs.gov',
  'nih.gov',
  'cdc.gov',
  'epa.gov',
  'energy.gov',
  'nsf.gov',
  'fws.gov',
  'census.gov',
  'loc.gov',
  'archives.gov',
  'nps.gov',
  // Museums and science centres
  'si.edu',
  'amnh.org',
  'exploratorium.edu',
  'metmuseum.org',
  'britishmuseum.org',
  'nhm.ac.uk',
  // International bodies
  'who.int',
  'unesco.org',
  'un.org',
  'esa.int',
  'nobelprize.org',
  // Lessons, open textbooks and science for students
  'khanacademy.org',
  'ck12.org',
  'openstax.org',
  'oercommons.org',
  'pbs.org',
  'pbslearningmedia.org',
  'bbc.co.uk',
  'phet.colorado.edu',
  'nrich.maths.org',
  'snexplores.org',
  'nationalgeographic.com',
  'nationalgeographic.org',
  'nature.com',
  'ourworldindata.org',
  // Reading, poetry and public-domain books
  'readwritethink.org',
  'poetryfoundation.org',
  'folger.edu',
  'gutenberg.org',
  // Dictionaries and encyclopedias in each language taught
  'merriam-webster.com',
  'rae.es',
  'cervantesvirtual.com',
  'enciclopediapr.org',
  'larousse.fr',
  'lumni.fr',
  'bnf.fr',
  'duden.de',
  'dwds.de',
  'planet-schule.de',
  'treccani.it',
  'infopedia.pt',
  'priberam.org',
  'zdic.net',
] as const;

export interface Source {
  readonly url: string;
  readonly title: string;
  /** The approved site it belongs to, e.g. nasa.gov. */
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

/** A listed title is at most this long, ellipsis included. */
const maxTitleLength = 120;

/**
 * A page title made readable: a site's section prefix ("Standards::Science::Ecosystems") keeps
 * only its last part, spaces collapse, and a long title is shortened at a word break with "…".
 */
function tidyTitle(raw: string, site: string): string {
  const parts = raw
    .split('::')
    .map((part) => part.replace(/\s+/gu, ' ').trim())
    .filter((part) => part !== '');
  const title = parts.at(-1) ?? site;
  if (title.length <= maxTitleLength) return title;
  const cut = title.slice(0, maxTitleLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–-]+$/u, '')}…`;
}

/** The links found, kept once each when on an approved site; at most `maxSources`. */
export function trustedSources(
  found: readonly { readonly url: string; readonly title: string }[],
): Source[] {
  const kept: Source[] = [];
  for (const { url, title } of found) {
    const site = trustedSiteOf(url);
    if (site === null || kept.some((s) => s.url === url)) continue;
    kept.push({ url, title: tidyTitle(title, site), site });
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
