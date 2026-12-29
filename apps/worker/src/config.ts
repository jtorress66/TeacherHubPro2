import { z } from 'zod';
import { err, ok, type Result } from '@thp/domain';

export interface DatabaseConfig {
  readonly databaseUrl: string;
}

const missing = 'DATABASE_URL is required (postgres://user:password@host:port/database).';

const schema = z.object({
  DATABASE_URL: z
    .string({ error: missing })
    .min(1, missing)
    .refine(
      (value) =>
        URL.canParse(value) && ['postgres:', 'postgresql:'].includes(new URL(value).protocol),
      'DATABASE_URL must be a postgres:// or postgresql:// address.',
    ),
});

/** Validates the database settings from the environment at the edge of the app. */
export function parseDatabaseConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<DatabaseConfig, string> {
  const parsed = schema.safeParse(env);
  if (!parsed.success) return err(parsed.error.issues[0]?.message ?? missing);
  return ok({ databaseUrl: parsed.data.DATABASE_URL });
}

export interface StripeConfig {
  readonly secretKey: string;
}

/** The Stripe key for `pnpm stripe:setup`; whitespace pasted along with the key is removed. */
export function parseStripeConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<StripeConfig, string> {
  const key = env.STRIPE_SECRET_KEY?.trim() ?? '';
  if (key === '') return err('STRIPE_SECRET_KEY is required.');
  if (!/^(sk|rk)_(test|live)_\S+$/.test(key)) {
    return err('STRIPE_SECRET_KEY must be a secret key (sk_ or rk_), not a publishable key.');
  }
  return ok({ secretKey: key });
}

export type LlmConfig =
  | { readonly provider: 'local' }
  | { readonly provider: 'anthropic'; readonly apiKey: string; readonly model: string | null };

/**
 * Which model drafts plans. `LLM_PROVIDER=local` is the scripted stand-in for tests and local
 * runs; without the setting, a configured ANTHROPIC_API_KEY means Claude.
 */
export function parseLlmConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<LlmConfig, string> {
  const apiKey = env.ANTHROPIC_API_KEY?.trim() ?? '';
  const chosen = env.LLM_PROVIDER?.trim().toLowerCase() ?? '';
  const provider = chosen !== '' ? chosen : apiKey === '' ? 'local' : 'anthropic';
  if (provider === 'local') return ok({ provider });
  if (provider !== 'anthropic') return err('LLM_PROVIDER must be "anthropic" or "local".');
  if (apiKey === '') return err('ANTHROPIC_API_KEY is required when LLM_PROVIDER is "anthropic".');
  const model = env.ANTHROPIC_MODEL?.trim() ?? '';
  return ok({ provider, apiKey, model: model === '' ? null : model });
}

export const defaultVoice = 'nova';

export type TtsConfig =
  | { readonly provider: 'local'; readonly voice: string }
  | { readonly provider: 'openai'; readonly apiKey: string; readonly voice: string };

/**
 * Which service reads text aloud. `TTS_PROVIDER=local` is the silent stand-in for tests and
 * local runs; without the setting, a configured OPENAI_API_KEY means OpenAI.
 */
export function parseTtsConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<TtsConfig, string> {
  const apiKey = env.OPENAI_API_KEY?.trim() ?? '';
  const chosen = env.TTS_PROVIDER?.trim().toLowerCase() ?? '';
  const chosenVoice = env.OPENAI_TTS_VOICE?.trim() ?? '';
  const voice = chosenVoice === '' ? defaultVoice : chosenVoice;
  const provider = chosen !== '' ? chosen : apiKey === '' ? 'local' : 'openai';
  if (provider === 'local') return ok({ provider, voice });
  if (provider !== 'openai') return err('TTS_PROVIDER must be "openai" or "local".');
  if (apiKey === '') return err('OPENAI_API_KEY is required when TTS_PROVIDER is "openai".');
  return ok({ provider, apiKey, voice });
}

export type PictureConfig =
  /** A free practice picture for tests and local runs, never on the live site. */
  | { readonly provider: 'local' }
  /** The live site without a picture service: pictures wait, and nothing stands in for them. */
  | { readonly provider: 'none' }
  | { readonly provider: 'openai'; readonly apiKey: string; readonly model?: string };

/**
 * Which service draws the illustrations of course lessons: OpenAI wherever it reads aloud, or
 * where `PICTURE_PROVIDER=openai`. Anything else is the free stand-in, except on the live site,
 * where a practice picture must never pass for a real one.
 */
export function parsePictureConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<PictureConfig, string> {
  const isLive = env.APP_ENV?.trim().toLowerCase() === 'production';
  const standIn: PictureConfig = { provider: isLive ? 'none' : 'local' };
  const chosen = env.PICTURE_PROVIDER?.trim().toLowerCase() ?? '';
  if (chosen === 'local') return ok(standIn);
  if (chosen !== '' && chosen !== 'openai') {
    return err('PICTURE_PROVIDER must be "openai" or "local".');
  }
  const tts = parseTtsConfig(chosen === 'openai' ? { ...env, TTS_PROVIDER: 'openai' } : env);
  if (!tts.ok) {
    return err(
      chosen === '' ? tts.error : 'OPENAI_API_KEY is required when PICTURE_PROVIDER is "openai".',
    );
  }
  if (tts.value.provider === 'local') return ok(standIn);
  const model = env.OPENAI_PICTURE_MODEL?.trim() ?? '';
  return ok({
    provider: 'openai',
    apiKey: tts.value.apiKey,
    ...(model === '' ? {} : { model }),
  });
}

export type MailConfig = (
  | { readonly provider: 'local' }
  | {
      readonly provider: 'resend';
      readonly apiKey: string;
      readonly from: string;
      /** Where replies go (MAIL_REPLY_TO), when it is a valid email. */
      readonly replyTo?: string;
    }
) & {
  /** The site address, for links in emails (empty when not set: then nothing is sent). */
  readonly appUrl: string;
  /**
   * Whether sent mail reaches a person: always with Resend; with the stand-in, only outside
   * production (where the development mail page shows it). Reminders wait until it does.
   */
  readonly delivers: boolean;
  /**
   * The one address the business assistant's morning brief is emailed to: BUSINESS_BRIEF_EMAIL,
   * or else MAIL_REPLY_TO (the owner's inbox); null when neither is a valid email.
   */
  readonly briefTo: string | null;
};

const validEmail = (value: string | undefined): string | null => {
  const email = value?.trim() ?? '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) ? email : null;
};

const briefToFrom = (env: Readonly<Record<string, string | undefined>>): string | null =>
  validEmail(env.BUSINESS_BRIEF_EMAIL) ?? validEmail(env.MAIL_REPLY_TO);

/**
 * How email goes out. `MAIL_PROVIDER=local` (the default until go-live) keeps mail in the
 * database; `resend` sends it with RESEND_API_KEY from the verified MAIL_FROM address.
 */
export function parseMailConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<MailConfig, string> {
  const appUrl = (env.APP_URL?.trim() ?? '').replace(/\/$/u, '');
  // Without the site address emails would carry broken links: start anyway, sending nothing.
  const briefTo = briefToFrom(env);
  if (appUrl === '') return ok({ provider: 'local', appUrl, delivers: false, briefTo });
  const chosen = env.MAIL_PROVIDER?.trim().toLowerCase() ?? '';
  const provider = chosen === '' ? 'local' : chosen;
  if (provider === 'local') {
    return ok({
      provider,
      appUrl,
      delivers: env.APP_ENV?.trim().toLowerCase() !== 'production',
      briefTo,
    });
  }
  if (provider !== 'resend') return err('MAIL_PROVIDER must be "resend" or "local".');
  const apiKey = env.RESEND_API_KEY?.trim() ?? '';
  const from = env.MAIL_FROM?.trim() ?? '';
  if (apiKey === '' || from === '') {
    return err('RESEND_API_KEY and MAIL_FROM are required when MAIL_PROVIDER is "resend".');
  }
  const replyTo = env.MAIL_REPLY_TO?.trim() ?? '';
  const replies = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(replyTo) ? { replyTo } : {};
  return ok({ provider, apiKey, from, ...replies, appUrl, delivers: true, briefTo });
}

/** For the start-up log: the address links in emails use, so a stale APP_URL shows at once. */
export const emailLinksLine = (mail: MailConfig): string =>
  mail.appUrl === ''
    ? 'Email links: APP_URL is not set, so no email is sent.'
    : `Email links use ${mail.appUrl}`;

export type LtiConfig =
  | { readonly provider: 'off' }
  | { readonly provider: 'local' }
  | { readonly provider: 'on'; readonly encryptionKey: string };

/**
 * Whether the worker sends grades to schools' course systems (LTI), as the web app's LTI_PROVIDER:
 * off by default, "local" for the pretend course system (never in production), or "on", which
 * signs with the tool's key sealed by TOKEN_ENCRYPTION_KEY (the web app's).
 */
export function parseLtiConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<LtiConfig, string> {
  const chosen = env.LTI_PROVIDER?.trim().toLowerCase() ?? '';
  const provider = chosen === '' ? 'off' : chosen;
  if (provider === 'off') return ok({ provider });
  if (provider === 'local') {
    return env.APP_ENV?.trim().toLowerCase() === 'production'
      ? err('LTI_PROVIDER=local is only allowed when APP_ENV is development or test.')
      : ok({ provider });
  }
  if (provider !== 'on') return err('LTI_PROVIDER must be off, local or on.');
  const encryptionKey = env.TOKEN_ENCRYPTION_KEY?.trim() ?? '';
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    return err('TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded.');
  }
  return ok({ provider, encryptionKey });
}

export type GoogleSeoConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | {
      readonly provider: 'google';
      readonly clientEmail: string;
      readonly privateKey: string;
      readonly siteUrl: string;
    };

export type BingSeoConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | { readonly provider: 'bing'; readonly apiKey: string; readonly siteUrl: string };

/** The site audit reads the real website in production, and a made-up one elsewhere. */
export interface SiteAuditConfig {
  readonly provider: 'web' | 'sample';
  readonly siteUrl: string;
}

export type PageSpeedConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | { readonly provider: 'google'; readonly apiKey: string };

export interface SeoConfig {
  readonly google: GoogleSeoConfig;
  readonly bing: BingSeoConfig;
  readonly site: SiteAuditConfig;
  readonly pageSpeed: PageSpeedConfig;
}

const serviceAccountKey = z.object({
  client_email: z.string().min(1),
  private_key: z.string().min(1),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

/** A setting's value, or the default when it is unset or blank. */
const orDefault = (value: string | undefined, fallback: string): string => {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? fallback : trimmed;
};

const keyFileError =
  'GOOGLE_SEARCH_CONSOLE_KEY must be the service account key file (JSON) from Google Cloud.';

/**
 * Where the SEO page's numbers come from. GOOGLE_SEARCH_CONSOLE_KEY holds the whole key file of
 * a service account added as a user in Search Console; BING_WEBMASTER_API_KEY is the key from
 * Bing Webmaster Tools' API access; PAGESPEED_API_KEY is a Google Cloud API key allowed to call
 * PageSpeed Insights. Without a key: sample numbers outside production, and "Not connected" in
 * production. The weekly site audit reads SITE_AUDIT_URL (teacherhubpro.com unless set) in
 * production, and a made-up site elsewhere.
 */
export function parseSeoConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<SeoConfig, string> {
  const production = env.APP_ENV?.trim().toLowerCase() === 'production';
  const unset = production ? ({ provider: 'off' } as const) : ({ provider: 'sample' } as const);
  const googleKey = env.GOOGLE_SEARCH_CONSOLE_KEY?.trim() ?? '';
  const bingKey = env.BING_WEBMASTER_API_KEY?.trim() ?? '';
  const speedKey = env.PAGESPEED_API_KEY?.trim() ?? '';
  let google: GoogleSeoConfig = unset;
  if (googleKey !== '') {
    const parsed = serviceAccountKey.safeParse(parseJson(googleKey));
    if (!parsed.success) return err(keyFileError);
    google = {
      provider: 'google',
      clientEmail: parsed.data.client_email,
      privateKey: parsed.data.private_key,
      siteUrl: orDefault(env.GOOGLE_SEARCH_CONSOLE_SITE, 'sc-domain:teacherhubpro.com'),
    };
  }
  const bing: BingSeoConfig =
    bingKey === ''
      ? unset
      : {
          provider: 'bing',
          apiKey: bingKey,
          siteUrl: orDefault(env.BING_WEBMASTER_SITE, 'https://teacherhubpro.com/'),
        };
  const site: SiteAuditConfig = {
    provider: production ? 'web' : 'sample',
    siteUrl: orDefault(env.SITE_AUDIT_URL, 'https://teacherhubpro.com').replace(/\/+$/u, ''),
  };
  const pageSpeed: PageSpeedConfig =
    speedKey === '' ? unset : { provider: 'google', apiKey: speedKey };
  return ok({ google, bing, site, pageSpeed });
}

export type StripeHealthConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | { readonly provider: 'stripe'; readonly secretKey: string };

export type AnthropicCostConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | { readonly provider: 'anthropic'; readonly adminKey: string };

export type BunnyBillConfig =
  | { readonly provider: 'sample' }
  | { readonly provider: 'off' }
  | { readonly provider: 'bunny'; readonly apiKey: string };

export interface HealthConfig {
  readonly stripe: StripeHealthConfig;
  readonly anthropic: AnthropicCostConfig;
  readonly bunny: BunnyBillConfig;
}

const adminKeyError =
  'ANTHROPIC_ADMIN_KEY must be an Admin API key (it starts with sk-ant-admin), from the Claude Console.';

/**
 * Where the Business health page's numbers come from: STRIPE_SECRET_KEY (what customers paid),
 * ANTHROPIC_ADMIN_KEY (an Admin API key, for the Claude bill) and BUNNY_API_KEY (the Bunny
 * account key, for its bill). Without a key: sample numbers outside production, and "Not
 * connected" in production.
 */
export function parseHealthConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<HealthConfig, string> {
  const production = env.APP_ENV?.trim().toLowerCase() === 'production';
  const unset = production ? ({ provider: 'off' } as const) : ({ provider: 'sample' } as const);
  const stripeKey = env.STRIPE_SECRET_KEY?.trim() ?? '';
  const adminKey = env.ANTHROPIC_ADMIN_KEY?.trim() ?? '';
  const bunnyKey = env.BUNNY_API_KEY?.trim() ?? '';
  if (adminKey !== '' && !adminKey.startsWith('sk-ant-admin')) return err(adminKeyError);
  return ok({
    stripe: stripeKey === '' ? unset : { provider: 'stripe', secretKey: stripeKey },
    anthropic: adminKey === '' ? unset : { provider: 'anthropic', adminKey },
    bunny: bunnyKey === '' ? unset : { provider: 'bunny', apiKey: bunnyKey },
  });
}
