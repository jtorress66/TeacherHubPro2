import { describe, expect, it } from 'vitest';
import {
  parseDatabaseConfig,
  parseLlmConfig,
  parseLtiConfig,
  parseMailConfig,
  parseSeoConfig,
  parseHealthConfig,
  parseStripeConfig,
  parseTtsConfig,
  parsePictureConfig,
  emailLinksLine,
} from './config.ts';

describe('parseDatabaseConfig', () => {
  it('reads a Postgres connection string from DATABASE_URL', () => {
    expect(parseDatabaseConfig({ DATABASE_URL: 'postgres://thp:thp@localhost:5432/thp' })).toEqual({
      ok: true,
      value: { databaseUrl: 'postgres://thp:thp@localhost:5432/thp' },
    });
    expect(parseDatabaseConfig({ DATABASE_URL: 'postgresql://db.internal/thp' }).ok).toBe(true);
  });

  it('is an error when DATABASE_URL is missing', () => {
    expect(parseDatabaseConfig({})).toEqual({
      ok: false,
      error: 'DATABASE_URL is required (postgres://user:password@host:port/database).',
    });
  });

  it('is an error when DATABASE_URL is not a Postgres address', () => {
    expect(parseDatabaseConfig({ DATABASE_URL: 'mysql://localhost/thp' }).ok).toBe(false);
    expect(parseDatabaseConfig({ DATABASE_URL: 'not a url' }).ok).toBe(false);
  });
});

describe('parseStripeConfig', () => {
  it('reads a Stripe secret key, trimming pasted whitespace', () => {
    expect(parseStripeConfig({ STRIPE_SECRET_KEY: ' sk_test_xxxxxxxx\n' })).toEqual({
      ok: true,
      value: { secretKey: 'sk_test_xxxxxxxx' },
    });
    expect(parseStripeConfig({ STRIPE_SECRET_KEY: 'rk_live_xxxxxxxx' }).ok).toBe(true);
  });

  it('refuses a missing key and a publishable key', () => {
    expect(parseStripeConfig({})).toEqual({ ok: false, error: 'STRIPE_SECRET_KEY is required.' });
    expect(parseStripeConfig({ STRIPE_SECRET_KEY: 'pk_test_abc' })).toEqual({
      ok: false,
      error: 'STRIPE_SECRET_KEY must be a secret key (sk_ or rk_), not a publishable key.',
    });
  });
});

describe('parseLlmConfig', () => {
  it('uses Claude when a key is set, with an optional model', () => {
    expect(parseLlmConfig({ ANTHROPIC_API_KEY: ' sk-ant-x ' })).toEqual({
      ok: true,
      value: { provider: 'anthropic', apiKey: 'sk-ant-x', model: null },
    });
    expect(
      parseLlmConfig({ ANTHROPIC_API_KEY: 'k', ANTHROPIC_MODEL: 'claude-sonnet-5-5' }),
    ).toMatchObject({ value: { model: 'claude-sonnet-5-5' } });
  });

  it('uses the local stand-in when asked, or when there is no key', () => {
    expect(parseLlmConfig({})).toEqual({ ok: true, value: { provider: 'local' } });
    expect(parseLlmConfig({ LLM_PROVIDER: 'local', ANTHROPIC_API_KEY: 'k' })).toEqual({
      ok: true,
      value: { provider: 'local' },
    });
  });

  it('refuses Claude without a key and an unknown provider', () => {
    expect(parseLlmConfig({ LLM_PROVIDER: 'anthropic' })).toEqual({
      ok: false,
      error: 'ANTHROPIC_API_KEY is required when LLM_PROVIDER is "anthropic".',
    });
    expect(parseLlmConfig({ LLM_PROVIDER: 'gpt' }).ok).toBe(false);
  });
});

describe('parsePictureConfig', () => {
  const local = { ok: true, value: { provider: 'local' } };

  it('draws with OpenAI where OpenAI reads aloud, and with the stand-in elsewhere', () => {
    expect(parsePictureConfig({ OPENAI_API_KEY: ' k ' })).toEqual({
      ok: true,
      value: { provider: 'openai', apiKey: 'k' },
    });
    expect(parsePictureConfig({})).toEqual(local);
    expect(parsePictureConfig({ OPENAI_API_KEY: 'k', TTS_PROVIDER: 'local' })).toEqual(local);
  });

  it('can be chosen on its own, with another model', () => {
    expect(parsePictureConfig({ OPENAI_API_KEY: 'k', PICTURE_PROVIDER: 'Local' })).toEqual(local);
    expect(
      parsePictureConfig({
        OPENAI_API_KEY: 'k',
        TTS_PROVIDER: 'local',
        PICTURE_PROVIDER: 'openai',
        OPENAI_PICTURE_MODEL: 'gpt-image-2',
      }),
    ).toEqual({ ok: true, value: { provider: 'openai', apiKey: 'k', model: 'gpt-image-2' } });
  });

  it('never lets a practice picture stand in on the live site', () => {
    const none = { ok: true, value: { provider: 'none' } };
    expect(parsePictureConfig({ APP_ENV: 'production' })).toEqual(none);
    expect(parsePictureConfig({ APP_ENV: 'Production', PICTURE_PROVIDER: 'local' })).toEqual(none);
    expect(parsePictureConfig({ APP_ENV: 'production', OPENAI_API_KEY: 'k' })).toMatchObject({
      value: { provider: 'openai' },
    });
  });

  it('refuses an unknown service or a missing key', () => {
    expect(parsePictureConfig({ PICTURE_PROVIDER: 'robot' }).ok).toBe(false);
    expect(parsePictureConfig({ PICTURE_PROVIDER: 'openai' })).toEqual({
      ok: false,
      error: 'OPENAI_API_KEY is required when PICTURE_PROVIDER is "openai".',
    });
  });
});

describe('parseTtsConfig', () => {
  it('uses OpenAI when a key is set, with the nova voice unless another is chosen', () => {
    expect(parseTtsConfig({ OPENAI_API_KEY: ' sk-x ' })).toEqual({
      ok: true,
      value: { provider: 'openai', apiKey: 'sk-x', voice: 'nova' },
    });
    expect(parseTtsConfig({ OPENAI_API_KEY: 'k', OPENAI_TTS_VOICE: 'coral' })).toMatchObject({
      value: { voice: 'coral' },
    });
  });

  it('uses the local stand-in when asked, or when there is no key', () => {
    expect(parseTtsConfig({})).toEqual({ ok: true, value: { provider: 'local', voice: 'nova' } });
    expect(parseTtsConfig({ TTS_PROVIDER: 'local', OPENAI_API_KEY: 'k' })).toMatchObject({
      value: { provider: 'local' },
    });
  });

  it('refuses OpenAI without a key and an unknown provider', () => {
    expect(parseTtsConfig({ TTS_PROVIDER: 'openai' })).toEqual({
      ok: false,
      error: 'OPENAI_API_KEY is required when TTS_PROVIDER is "openai".',
    });
    expect(parseTtsConfig({ TTS_PROVIDER: 'robot' }).ok).toBe(false);
  });
});

describe('parseMailConfig', () => {
  const base = { APP_URL: 'https://teacherhubpro-web.onrender.com/' };

  it('uses the local stand-in by default, with the site address for links', () => {
    expect(parseMailConfig(base)).toEqual({
      ok: true,
      value: {
        provider: 'local',
        appUrl: 'https://teacherhubpro-web.onrender.com',
        delivers: true,
        briefTo: null,
      },
    });
  });

  it('in production, the stand-in delivers nothing: reminders wait for a real mailer', () => {
    expect(parseMailConfig({ ...base, APP_ENV: 'production' })).toMatchObject({
      ok: true,
      value: { provider: 'local', delivers: false },
    });
  });

  it('adds a valid reply-to address, and ignores one that is not an email', () => {
    const resend = {
      ...base,
      MAIL_PROVIDER: 'resend',
      RESEND_API_KEY: 're_x',
      MAIL_FROM: 'TeacherHubPro <hello@teacherhubpro.com>',
    };
    expect(parseMailConfig({ ...resend, MAIL_REPLY_TO: ' team@teacherhubpro.com ' })).toMatchObject(
      {
        value: { replyTo: 'team@teacherhubpro.com' },
      },
    );
    const bad = parseMailConfig({ ...resend, MAIL_REPLY_TO: 'not-an-email' });
    expect(bad.ok && 'replyTo' in bad.value).toBe(false);
  });

  it('sends real mail through Resend with a key and a sender', () => {
    expect(
      parseMailConfig({
        ...base,
        MAIL_PROVIDER: 'resend',
        RESEND_API_KEY: ' re_x ',
        MAIL_FROM: 'TeacherHubPro <hello@teacherhubpro.com>',
      }),
    ).toEqual({
      ok: true,
      value: {
        provider: 'resend',
        apiKey: 're_x',
        from: 'TeacherHubPro <hello@teacherhubpro.com>',
        appUrl: 'https://teacherhubpro-web.onrender.com',
        delivers: true,
        briefTo: null,
      },
    });
  });

  it('without the site address, starts anyway with reminders off (links need it)', () => {
    expect(parseMailConfig({})).toEqual({
      ok: true,
      value: { provider: 'local', appUrl: '', delivers: false, briefTo: null },
    });
  });

  it('emails the morning brief to BUSINESS_BRIEF_EMAIL, or else the owner’s reply-to inbox', () => {
    expect(parseMailConfig({ ...base, MAIL_REPLY_TO: 'jtorres@teacherhubpro.com' })).toMatchObject({
      value: { briefTo: 'jtorres@teacherhubpro.com' },
    });
    expect(
      parseMailConfig({
        ...base,
        MAIL_REPLY_TO: 'jtorres@teacherhubpro.com',
        BUSINESS_BRIEF_EMAIL: ' founder@teacherhubpro.com ',
      }),
    ).toMatchObject({ value: { briefTo: 'founder@teacherhubpro.com' } });
    expect(parseMailConfig({ ...base, BUSINESS_BRIEF_EMAIL: 'nope' })).toMatchObject({
      value: { briefTo: null },
    });
  });

  it('is an error when Resend is chosen without its key or sender', () => {
    expect(parseMailConfig({ ...base, MAIL_PROVIDER: 'resend', MAIL_FROM: 'a@b.c' })).toEqual({
      ok: false,
      error: 'RESEND_API_KEY and MAIL_FROM are required when MAIL_PROVIDER is "resend".',
    });
    expect(parseMailConfig({ ...base, MAIL_PROVIDER: 'pigeon' }).ok).toBe(false);
  });
});

describe('emailLinksLine', () => {
  it('names the address email links use, for the start-up log', () => {
    expect(
      emailLinksLine({
        provider: 'local',
        appUrl: 'https://teacherhubpro.com',
        delivers: true,
        briefTo: null,
      }),
    ).toBe('Email links use https://teacherhubpro.com');
  });

  it('says so when no address is set', () => {
    expect(emailLinksLine({ provider: 'local', appUrl: '', delivers: false, briefTo: null })).toBe(
      'Email links: APP_URL is not set, so no email is sent.',
    );
  });
});

describe('parseLtiConfig', () => {
  const key = Buffer.alloc(32, 7).toString('base64');

  it('keeps sending grades to course systems off unless LTI_PROVIDER turns it on', () => {
    expect(parseLtiConfig({})).toEqual({ ok: true, value: { provider: 'off' } });
    expect(parseLtiConfig({ LTI_PROVIDER: ' Off ' })).toEqual({
      ok: true,
      value: { provider: 'off' },
    });
  });

  it('sends to the pretend course system in development and tests only', () => {
    expect(parseLtiConfig({ LTI_PROVIDER: 'local' })).toEqual({
      ok: true,
      value: { provider: 'local' },
    });
    expect(parseLtiConfig({ LTI_PROVIDER: 'local', APP_ENV: 'production' })).toEqual({
      ok: false,
      error: 'LTI_PROVIDER=local is only allowed when APP_ENV is development or test.',
    });
  });

  it('signs with the tool key sealed by TOKEN_ENCRYPTION_KEY when on', () => {
    expect(parseLtiConfig({ LTI_PROVIDER: 'on', TOKEN_ENCRYPTION_KEY: key })).toEqual({
      ok: true,
      value: { provider: 'on', encryptionKey: key },
    });
    expect(parseLtiConfig({ LTI_PROVIDER: 'on', TOKEN_ENCRYPTION_KEY: 'short' })).toEqual({
      ok: false,
      error: 'TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded.',
    });
    expect(parseLtiConfig({ LTI_PROVIDER: 'canvas' })).toEqual({
      ok: false,
      error: 'LTI_PROVIDER must be off, local or on.',
    });
  });
});

describe('provider names', () => {
  it('are read whatever their capitals', () => {
    expect(parseLlmConfig({ LLM_PROVIDER: 'Local' })).toEqual({
      ok: true,
      value: { provider: 'local' },
    });
    expect(parseTtsConfig({ TTS_PROVIDER: 'LOCAL' })).toMatchObject({
      value: { provider: 'local' },
    });
    expect(
      parseMailConfig({
        APP_URL: 'https://teacherhubpro.com',
        APP_ENV: 'Production',
        MAIL_PROVIDER: 'Local',
      }),
    ).toMatchObject({ value: { provider: 'local', delivers: false } });
  });
});

describe('parseSeoConfig', () => {
  const pem = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n';
  const key = JSON.stringify({
    type: 'service_account',
    client_email: 'seo-reader@teacherhubpro.iam.gserviceaccount.com',
    private_key: pem,
  });

  it('uses sample numbers outside production when no key is set', () => {
    expect(parseSeoConfig({ APP_ENV: 'test' })).toEqual({
      ok: true,
      value: {
        google: { provider: 'sample' },
        bing: { provider: 'sample' },
        site: { provider: 'sample', siteUrl: 'https://teacherhubpro.com' },
        pageSpeed: { provider: 'sample' },
      },
    });
  });

  it('leaves search engines without a key not connected in production', () => {
    expect(parseSeoConfig({ APP_ENV: 'production' })).toEqual({
      ok: true,
      value: {
        google: { provider: 'off' },
        bing: { provider: 'off' },
        site: { provider: 'web', siteUrl: 'https://teacherhubpro.com' },
        pageSpeed: { provider: 'off' },
      },
    });
  });

  it('reads the Google service account key file and the Bing API key', () => {
    expect(
      parseSeoConfig({
        APP_ENV: 'production',
        GOOGLE_SEARCH_CONSOLE_KEY: ` ${key} `,
        BING_WEBMASTER_API_KEY: ' bing-key ',
      }),
    ).toEqual({
      ok: true,
      value: {
        google: {
          provider: 'google',
          clientEmail: 'seo-reader@teacherhubpro.iam.gserviceaccount.com',
          privateKey: pem,
          siteUrl: 'sc-domain:teacherhubpro.com',
        },
        bing: { provider: 'bing', apiKey: 'bing-key', siteUrl: 'https://teacherhubpro.com/' },
        site: { provider: 'web', siteUrl: 'https://teacherhubpro.com' },
        pageSpeed: { provider: 'off' },
      },
    });
  });

  it('reads the PageSpeed Insights key, and audits another site address when it is set', () => {
    expect(
      parseSeoConfig({
        APP_ENV: 'production',
        PAGESPEED_API_KEY: ' speed-key ',
        SITE_AUDIT_URL: ' https://www.teacherhubpro.com/ ',
      }),
    ).toMatchObject({
      value: {
        site: { provider: 'web', siteUrl: 'https://www.teacherhubpro.com' },
        pageSpeed: { provider: 'google', apiKey: 'speed-key' },
      },
    });
  });

  it('takes other site addresses when they are set', () => {
    expect(
      parseSeoConfig({
        GOOGLE_SEARCH_CONSOLE_KEY: key,
        GOOGLE_SEARCH_CONSOLE_SITE: 'https://www.teacherhubpro.com/',
        BING_WEBMASTER_API_KEY: 'bing-key',
        BING_WEBMASTER_SITE: 'https://www.teacherhubpro.com/',
      }),
    ).toMatchObject({
      value: {
        google: { siteUrl: 'https://www.teacherhubpro.com/' },
        bing: { siteUrl: 'https://www.teacherhubpro.com/' },
      },
    });
  });

  it('refuses a Google key that is not a service account key file', () => {
    const error =
      'GOOGLE_SEARCH_CONSOLE_KEY must be the service account key file (JSON) from Google Cloud.';
    expect(parseSeoConfig({ GOOGLE_SEARCH_CONSOLE_KEY: 'not json' })).toEqual({
      ok: false,
      error,
    });
    expect(parseSeoConfig({ GOOGLE_SEARCH_CONSOLE_KEY: '{"client_email":"a@b.c"}' })).toEqual({
      ok: false,
      error,
    });
  });
});

describe('parseHealthConfig', () => {
  it('uses sample numbers outside production and "not connected" in production without keys', () => {
    expect(parseHealthConfig({ APP_ENV: 'test' })).toEqual({
      ok: true,
      value: {
        stripe: { provider: 'sample' },
        anthropic: { provider: 'sample' },
        bunny: { provider: 'sample' },
      },
    });
    expect(parseHealthConfig({ APP_ENV: 'production' })).toEqual({
      ok: true,
      value: {
        stripe: { provider: 'off' },
        anthropic: { provider: 'off' },
        bunny: { provider: 'off' },
      },
    });
  });

  it('reads the Stripe key, the Anthropic Admin key and the Bunny account key', () => {
    expect(
      parseHealthConfig({
        APP_ENV: 'production',
        STRIPE_SECRET_KEY: ' sk_live_abc ',
        ANTHROPIC_ADMIN_KEY: 'sk-ant-admin01-xyz',
        BUNNY_API_KEY: 'bunny-account-key',
      }),
    ).toEqual({
      ok: true,
      value: {
        stripe: { provider: 'stripe', secretKey: 'sk_live_abc' },
        anthropic: { provider: 'anthropic', adminKey: 'sk-ant-admin01-xyz' },
        bunny: { provider: 'bunny', apiKey: 'bunny-account-key' },
      },
    });
  });

  it('refuses an ordinary Claude key where the Admin key goes', () => {
    expect(parseHealthConfig({ ANTHROPIC_ADMIN_KEY: 'sk-ant-api03-abc' })).toEqual({
      ok: false,
      error:
        'ANTHROPIC_ADMIN_KEY must be an Admin API key (it starts with sk-ant-admin), from the Claude Console.',
    });
  });
});
