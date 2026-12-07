// How a visitor first found the website: a search engine, a social network, an AI chat, an email,
// another website, a tagged link we shared, or typed in directly. Only the channel, the other
// site's address and the campaign name are kept; never anything about the person.

export const arrivalChannels = [
  'google',
  'bing',
  'other_search',
  'ai_chat',
  'linkedin',
  'youtube',
  'facebook',
  'instagram',
  'x',
  'email',
  'other_site',
  'campaign',
  'direct',
] as const;
export type ArrivalChannel = (typeof arrivalChannels)[number];

export interface Arrival {
  readonly channel: ArrivalChannel;
  /** The other website or the campaign source, when the channel is not a known one. */
  readonly site: string | null;
  /** The campaign name from a tagged link (utm_campaign). */
  readonly campaign: string | null;
  /** The first page they opened, without its query. */
  readonly landing: string;
}

const maxTag = 80;
const maxLanding = 200;

/** Website addresses by channel, matched on the address or any part above it. */
const hostsByChannel: readonly (readonly [ArrivalChannel, readonly string[]])[] = [
  // Gmail and Gemini live on google.com, so these are matched before any Google search site.
  ['email', ['mail.google.com', 'outlook.live.com', 'outlook.office.com', 'mail.yahoo.com']],
  [
    'ai_chat',
    [
      'chatgpt.com',
      'chat.openai.com',
      'gemini.google.com',
      'perplexity.ai',
      'claude.ai',
      'copilot.microsoft.com',
    ],
  ],
  ['bing', ['bing.com']],
  [
    'other_search',
    ['duckduckgo.com', 'search.yahoo.com', 'ecosia.org', 'search.brave.com', 'baidu.com'],
  ],
  ['linkedin', ['linkedin.com', 'lnkd.in']],
  ['youtube', ['youtube.com', 'youtu.be']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me']],
  ['instagram', ['instagram.com']],
  ['x', ['x.com', 'twitter.com', 't.co']],
];

/** Names people put in utm_source, by channel. */
const sourcesByChannel: Readonly<Record<string, ArrivalChannel>> = {
  google: 'google',
  bing: 'bing',
  linkedin: 'linkedin',
  youtube: 'youtube',
  facebook: 'facebook',
  fb: 'facebook',
  instagram: 'instagram',
  ig: 'instagram',
  x: 'x',
  twitter: 'x',
  email: 'email',
  newsletter: 'email',
  chatgpt: 'ai_chat',
};

const isOrUnder = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

function channelOfHost(host: string): ArrivalChannel | null {
  const matching = hostsByChannel.find(([, hosts]) =>
    hosts.some((domain) => isOrUnder(host, domain)),
  );
  if (matching !== undefined) return matching[0];
  // Any Google search site (google.com, google.com.pr, google.es…); Gmail and Gemini matched above.
  return /(^|\.)google\.[a-z.]+$/u.test(host) ? 'google' : null;
}

const tag = (text: string | null): string | null => {
  const trimmed = text?.trim() ?? '';
  return trimmed === '' ? null : trimmed.slice(0, maxTag);
};

function hostOf(url: string | null): string | null {
  if (url === null || url === '') return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, '');
  } catch {
    return null;
  }
}

/** How a visit arrived, from its referrer and the campaign tags on the link. */
export function arrivalFrom(visit: {
  readonly referrer: string | null;
  /** This website's own address, so moving between our pages counts as direct. */
  readonly ownHost: string;
  readonly path: string;
  readonly utmSource: string | null;
  readonly utmMedium: string | null;
  readonly utmCampaign: string | null;
}): Arrival {
  const landing = visit.path.slice(0, maxLanding);
  const campaign = tag(visit.utmCampaign);
  const source = tag(visit.utmSource);
  if (source !== null) {
    const known =
      sourcesByChannel[source.toLowerCase()] ??
      (visit.utmMedium?.trim().toLowerCase() === 'email' ? 'email' : null);
    return known === null
      ? { channel: 'campaign', site: source, campaign, landing }
      : { channel: known, site: null, campaign, landing };
  }
  const host = hostOf(visit.referrer);
  const ownHost = visit.ownHost.toLowerCase().replace(/^www\./u, '');
  if (host === null || isOrUnder(host, ownHost)) {
    return { channel: 'direct', site: null, campaign, landing };
  }
  const channel = channelOfHost(host);
  return channel === null
    ? { channel: 'other_site', site: host.slice(0, maxTag), campaign, landing }
    : { channel, site: null, campaign, landing };
}

const textOrNull = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.slice(0, max) : null;

/** The arrival as kept in the visitor's cookie. */
export const encodeArrival = (arrival: Arrival): string =>
  encodeURIComponent(JSON.stringify(arrival));

/** The arrival from a cookie, or null when it is missing or not one we wrote. */
export function decodeArrival(raw: string | undefined): Arrival | null {
  if (raw === undefined) return null;
  let value: unknown;
  try {
    value = JSON.parse(decodeURIComponent(raw));
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const fields = value as Record<string, unknown>;
  const channel = fields.channel;
  const landing = textOrNull(fields.landing, maxLanding);
  if (!(arrivalChannels as readonly unknown[]).includes(channel) || landing === null) return null;
  return {
    channel: channel as ArrivalChannel,
    site: textOrNull(fields.site, maxTag),
    campaign: textOrNull(fields.campaign, maxTag),
    landing,
  };
}
