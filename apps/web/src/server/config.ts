import { z } from 'zod';
import { businessCapCents, err, ok, type Result } from '@thp/domain';

export type AppEnv = 'development' | 'test' | 'production';

export type BillingConfig =
  | { readonly provider: 'local'; readonly secret: string }
  | { readonly provider: 'stripe'; readonly secretKey: string; readonly webhookSecret: string };

export type GoogleConfig =
  | { readonly provider: 'local'; readonly secret: string }
  | { readonly provider: 'google'; readonly clientId: string; readonly clientSecret: string };

export type ClassroomConfig =
  | { readonly provider: 'local' }
  | {
      readonly provider: 'google';
      readonly clientId: string;
      readonly clientSecret: string;
      /** Encrypts teachers' Classroom refresh tokens at rest. */
      readonly encryptionKey: string;
    };

/** Canva: off (no button anywhere), the local stand-in, or Canva's Connect API. */
export type CanvaConfig =
  | { readonly provider: 'off' }
  | { readonly provider: 'local' }
  | {
      readonly provider: 'canva';
      readonly clientId: string;
      readonly clientSecret: string;
      /** Encrypts teachers' Canva refresh tokens at rest. */
      readonly encryptionKey: string;
    };

/** Microsoft (OneDrive): off (no button anywhere), the local stand-in, or Microsoft itself. */
export type MicrosoftConfig =
  | { readonly provider: 'off' }
  | { readonly provider: 'local' }
  | {
      readonly provider: 'microsoft';
      readonly clientId: string;
      readonly clientSecret: string;
      /** Encrypts teachers' Microsoft refresh tokens at rest. */
      readonly encryptionKey: string;
    };

/**
 * LTI 1.3 (Canvas, Schoology, Moodle, Brightspace launch TeacherHubPro): off until a school asks,
 * the pretend course system for development and tests, or on (its signing keys are sealed with
 * TOKEN_ENCRYPTION_KEY).
 */
export type LtiConfig =
  | { readonly provider: 'off' }
  | { readonly provider: 'local' }
  | { readonly provider: 'on'; readonly encryptionKey: string };

export interface WebConfig {
  readonly databaseUrl: string;
  readonly appUrl: string;
  readonly env: AppEnv;
  readonly billing: BillingConfig;
  readonly google: GoogleConfig;
  readonly classroom: ClassroomConfig;
  readonly canva: CanvaConfig;
  readonly microsoft: MicrosoftConfig;
  /**
   * Microsoft Teams (class rosters and assignments, school accounts only): off in production until
   * MICROSOFT_TEAMS=on, and only when Microsoft is on. OneDrive works either way.
   */
  readonly microsoftTeams: boolean;
  readonly lti: LtiConfig;
  /**
   * The voice that reads text aloud (the worker makes the audio with the same one); null when
   * the device's own voice reads instead.
   */
  readonly voice: string | null;
  /** Live games: the realtime server's address, and the secret both use to sign tickets. */
  readonly realtime: { readonly url: string; readonly ticketSecret: string };
  readonly mail: MailConfig;
  /** Turns on the first super admin setup page; null keeps it off. */
  readonly superAdminSetupKey: string | null;
  /** Where high-priority website leads are emailed; null sends none. */
  readonly leadsNotifyEmail: string | null;
  /**
   * The platform owner's sign-in email (OWNER_EMAIL): only the owner makes or unmakes super admins,
   * and no one else changes the owner's account. Null (not set) means no one can.
   */
  readonly ownerEmail: string | null;
  /**
   * The signing secret of the Resend webhook that tells the app an email arrived for the inbox
   * (RESEND_INBOUND_SECRET); null turns the inbox's webhook off.
   */
  readonly inboundSecret: string | null;
  /** The business assistant's monthly AI budget in US cents (BUSINESS_AI_MONTHLY_CAP_CENTS). */
  readonly businessCapCents: number;
  /** Optional integrations turned off because their settings are wrong; logged, never fatal. */
  readonly warnings: readonly string[];
}

/**
 * How email goes out: the local stand-in until go-live (kept in the database for the development
 * mail page), or Resend. `delivers` says whether mail reaches a person; the stand-in in
 * production does not, so the app offers no email until Resend is set up.
 */
export type MailConfig = (
  | { readonly provider: 'local' }
  | {
      readonly provider: 'resend';
      readonly apiKey: string;
      readonly from: string;
      /** Where replies go (MAIL_REPLY_TO), when it is a valid email. */
      readonly replyTo?: string;
    }
) & { readonly delivers: boolean };

const isEmail = (address: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(address);

function mailFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): Result<MailConfig, string> {
  const chosen = env.MAIL_PROVIDER?.trim() ?? '';
  const provider = chosen === '' ? 'local' : chosen;
  if (provider === 'local') return ok({ provider, delivers: appEnv !== 'production' });
  if (provider !== 'resend') return err('MAIL_PROVIDER must be local or resend');
  const apiKey = env.RESEND_API_KEY?.trim() ?? '';
  const from = env.MAIL_FROM?.trim() ?? '';
  if (apiKey === '' || from === '') {
    return err('RESEND_API_KEY and MAIL_FROM are required when MAIL_PROVIDER is resend');
  }
  const replyTo = env.MAIL_REPLY_TO?.trim() ?? '';
  return ok({
    provider,
    apiKey,
    from,
    ...(isEmail(replyTo) ? { replyTo } : {}),
    delivers: true,
  });
}

const required = (name: string) => ({ error: `${name} is required` });

const defaultVoice = 'nova';

/**
 * The voice the worker reads aloud with (TTS_PROVIDER=openai, as on the worker). Production
 * without it gets null: the device's own voice reads instead of the worker's silent stand-in.
 */
const voiceFrom = (
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): string | null => {
  const chosen = env.TTS_PROVIDER?.trim() ?? '';
  const hasKey = (env.OPENAI_API_KEY?.trim() ?? '') !== '';
  const provider = chosen !== '' ? chosen : hasKey ? 'openai' : 'local';
  if (provider !== 'openai' && appEnv === 'production') return null;
  const voice = env.OPENAI_TTS_VOICE?.trim() ?? '';
  return voice === '' ? defaultVoice : voice;
};
const localSecret = (name: string) =>
  z.string(required(name)).min(16, `${name} must be at least 16 characters`);

const shared = z.object({
  DATABASE_URL: z
    .string(required('DATABASE_URL'))
    .regex(/^postgres(ql)?:\/\/\S+$/, 'DATABASE_URL must be a postgres:// URL'),
  APP_URL: z
    .string(required('APP_URL'))
    .regex(/^https?:\/\/\S+$/, 'APP_URL must be an absolute http(s) URL'),
  APP_ENV: z.enum(['development', 'test', 'production']).default('production'),
  REALTIME_URL: z
    .string(required('REALTIME_URL'))
    .regex(/^https?:\/\/\S+$/, 'REALTIME_URL must be an absolute http(s) URL'),
  REALTIME_TICKET_SECRET: z
    .string(required('REALTIME_TICKET_SECRET'))
    .min(32, 'REALTIME_TICKET_SECRET must be at least 32 characters'),
});

const billing = z.discriminatedUnion(
  'BILLING_PROVIDER',
  [
    z.object({
      BILLING_PROVIDER: z.literal('local'),
      LOCAL_BILLING_SECRET: localSecret('LOCAL_BILLING_SECRET'),
    }),
    z.object({
      BILLING_PROVIDER: z.literal('stripe'),
      STRIPE_SECRET_KEY: z
        .string(required('STRIPE_SECRET_KEY'))
        .regex(/^(sk|rk)_(test|live)_\S+$/, 'STRIPE_SECRET_KEY must be a secret key (sk_ or rk_)'),
      STRIPE_WEBHOOK_SECRET: z
        .string(required('STRIPE_WEBHOOK_SECRET'))
        .startsWith('whsec_', 'STRIPE_WEBHOOK_SECRET must start with whsec_'),
    }),
  ],
  { error: 'BILLING_PROVIDER must be local or stripe' },
);

const google = z.discriminatedUnion(
  'GOOGLE_AUTH_PROVIDER',
  [
    z.object({
      GOOGLE_AUTH_PROVIDER: z.literal('local'),
      LOCAL_GOOGLE_SECRET: localSecret('LOCAL_GOOGLE_SECRET'),
    }),
    z.object({
      GOOGLE_AUTH_PROVIDER: z.literal('google'),
      GOOGLE_CLIENT_ID: z
        .string(required('GOOGLE_CLIENT_ID'))
        .min(1, 'GOOGLE_CLIENT_ID is required'),
      GOOGLE_CLIENT_SECRET: z
        .string(required('GOOGLE_CLIENT_SECRET'))
        .min(1, 'GOOGLE_CLIENT_SECRET is required'),
    }),
  ],
  { error: 'GOOGLE_AUTH_PROVIDER must be local or google' },
);

const schema = shared.and(billing).and(google);

const localOnly = (setting: string) =>
  `${setting}=local is only allowed when APP_ENV is development or test`;

/**
 * Google Classroom: the local stand-in unless CLASSROOM_PROVIDER=google, which needs the Google
 * client and a 32-byte TOKEN_ENCRYPTION_KEY. The stand-in is refused in production.
 */
function classroomFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): Result<ClassroomConfig, string> {
  const chosen = env.CLASSROOM_PROVIDER?.trim() ?? '';
  const provider = chosen === '' ? 'local' : chosen;
  if (provider === 'local') {
    return appEnv === 'production' ? err(localOnly('CLASSROOM_PROVIDER')) : ok({ provider });
  }
  if (provider !== 'google') return err('CLASSROOM_PROVIDER must be local or google');
  const encryptionKey = env.TOKEN_ENCRYPTION_KEY?.trim() ?? '';
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    return err('TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded');
  }
  const clientId = env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  if (clientId === '' || clientSecret === '') {
    return err('CLASSROOM_PROVIDER=google needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET');
  }
  return ok({ provider, clientId, clientSecret, encryptionKey });
}

/**
 * Canva: the local stand-in by default in development and tests, off by default in production
 * (where the stand-in is refused), and Canva's API with CANVA_PROVIDER=canva, which needs the
 * Canva client and TOKEN_ENCRYPTION_KEY.
 */
function canvaFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): Result<CanvaConfig, string> {
  const chosen = env.CANVA_PROVIDER?.trim() ?? '';
  const provider = chosen === '' ? (appEnv === 'production' ? 'off' : 'local') : chosen;
  if (provider === 'off') return ok({ provider });
  if (provider === 'local') {
    return appEnv === 'production' ? err(localOnly('CANVA_PROVIDER')) : ok({ provider });
  }
  if (provider !== 'canva') return err('CANVA_PROVIDER must be off, local or canva');
  const clientId = env.CANVA_CLIENT_ID?.trim() ?? '';
  const clientSecret = env.CANVA_CLIENT_SECRET?.trim() ?? '';
  if (clientId === '' || clientSecret === '') {
    return err('CANVA_PROVIDER=canva needs CANVA_CLIENT_ID and CANVA_CLIENT_SECRET');
  }
  const encryptionKey = env.TOKEN_ENCRYPTION_KEY?.trim() ?? '';
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    return err('TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded');
  }
  return ok({ provider, clientId, clientSecret, encryptionKey });
}

/**
 * Microsoft (OneDrive): the local stand-in by default in development and tests, off by default
 * in production (where the stand-in is refused), and the Microsoft identity platform and Graph
 * with MICROSOFT_PROVIDER=microsoft, which needs the app's client and TOKEN_ENCRYPTION_KEY.
 */
function microsoftFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): Result<MicrosoftConfig, string> {
  const chosen = env.MICROSOFT_PROVIDER?.trim() ?? '';
  const provider = chosen === '' ? (appEnv === 'production' ? 'off' : 'local') : chosen;
  if (provider === 'off') return ok({ provider });
  if (provider === 'local') {
    return appEnv === 'production' ? err(localOnly('MICROSOFT_PROVIDER')) : ok({ provider });
  }
  if (provider !== 'microsoft') return err('MICROSOFT_PROVIDER must be off, local or microsoft');
  const clientId = env.MICROSOFT_CLIENT_ID?.trim() ?? '';
  const clientSecret = env.MICROSOFT_CLIENT_SECRET?.trim() ?? '';
  if (clientId === '' || clientSecret === '') {
    return err(
      'MICROSOFT_PROVIDER=microsoft needs MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET',
    );
  }
  const encryptionKey = env.TOKEN_ENCRYPTION_KEY?.trim() ?? '';
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    return err('TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded');
  }
  return ok({ provider, clientId, clientSecret, encryptionKey });
}

/**
 * Microsoft Teams: on by default in development and tests (with the local stand-in), off by
 * default in production until the owner has tried it with a school account; MICROSOFT_TEAMS=on
 * or off (any case) overrides. It needs Microsoft itself on.
 */
function microsoftTeamsFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
  microsoft: MicrosoftConfig,
): Result<boolean, string> {
  const chosen = env.MICROSOFT_TEAMS?.trim().toLowerCase() ?? '';
  const setting = chosen === '' ? (appEnv === 'production' ? 'off' : 'on') : chosen;
  if (setting !== 'on' && setting !== 'off') return err('MICROSOFT_TEAMS must be on or off');
  if (setting === 'off') return ok(false);
  if (microsoft.provider !== 'off') return ok(true);
  return chosen === ''
    ? ok(false)
    : err('MICROSOFT_TEAMS=on needs Microsoft turned on (MICROSOFT_PROVIDER)');
}

/**
 * LTI: off by default everywhere (until a school asks), LTI_PROVIDER=local for the pretend course
 * system (refused in production), or on, which needs TOKEN_ENCRYPTION_KEY.
 */
function ltiFrom(
  env: Readonly<Record<string, string | undefined>>,
  appEnv: AppEnv,
): Result<LtiConfig, string> {
  const chosen = env.LTI_PROVIDER?.trim() ?? '';
  const provider = chosen === '' ? 'off' : chosen;
  if (provider === 'off') return ok({ provider });
  if (provider === 'local') {
    return appEnv === 'production' ? err(localOnly('LTI_PROVIDER')) : ok({ provider });
  }
  if (provider !== 'on') return err('LTI_PROVIDER must be off, local or on');
  const encryptionKey = env.TOKEN_ENCRYPTION_KEY?.trim() ?? '';
  if (Buffer.from(encryptionKey, 'base64').length !== 32) {
    return err('TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64 encoded');
  }
  return ok({ provider, encryptionKey });
}

/** The team address for high-priority leads, when it is a valid email; otherwise none. */
const leadsNotifyFrom = (env: Readonly<Record<string, string | undefined>>): string | null => {
  const address = env.LEADS_NOTIFY_EMAIL?.trim() ?? '';
  return isEmail(address) ? address : null;
};

/** The owner's sign-in email, when it is a valid email; otherwise no one is the owner. */
const ownerFrom = (env: Readonly<Record<string, string | undefined>>): string | null => {
  const address = env.OWNER_EMAIL?.trim() ?? '';
  return isEmail(address) ? address.toLowerCase() : null;
};

/** The first super admin setup key; blank means the setup page is off. */
const setupKeyFrom = (env: Readonly<Record<string, string | undefined>>): string | null => {
  const key = env.SUPER_ADMIN_SETUP_KEY?.trim() ?? '';
  return key === '' ? null : key;
};

/**
 * Validates the web app's environment once, at the edge. Every secret is required (there are no
 * defaults), APP_ENV defaults to production, and the local stand-ins are refused in production.
 */
export function parseWebConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<WebConfig, string> {
  // A key pasted into the host's settings often brings a space or line break along, and a
  // provider name or environment is easily typed with a capital ("Microsoft", "Production").
  const trimmed = Object.fromEntries(
    Object.entries(env).map(([name, value]) => [
      name,
      name.endsWith('_PROVIDER') || name === 'APP_ENV'
        ? value?.trim().toLowerCase()
        : value?.trim(),
    ]),
  );
  const parsed = schema.safeParse(trimmed);
  if (!parsed.success) return err(parsed.error.issues[0]?.message ?? 'Invalid configuration');
  const c = parsed.data;
  if (c.APP_ENV === 'production' && c.BILLING_PROVIDER === 'local')
    return err(localOnly('BILLING_PROVIDER'));
  if (c.APP_ENV === 'production' && c.GOOGLE_AUTH_PROVIDER === 'local')
    return err(localOnly('GOOGLE_AUTH_PROVIDER'));
  const classroom = classroomFrom(trimmed, c.APP_ENV);
  if (!classroom.ok) return classroom;
  const mail = mailFrom(trimmed, c.APP_ENV);
  if (!mail.ok) return mail;
  // Canva and Microsoft are optional: a wrong setting turns only that integration off.
  const warnings: string[] = [];
  const optional = <T>(setting: Result<T, string>, off: T): T => {
    if (setting.ok) return setting.value;
    warnings.push(setting.error);
    return off;
  };
  const canva = optional<CanvaConfig>(canvaFrom(trimmed, c.APP_ENV), { provider: 'off' });
  const microsoft = optional<MicrosoftConfig>(microsoftFrom(trimmed, c.APP_ENV), {
    provider: 'off',
  });
  const microsoftTeams = optional(microsoftTeamsFrom(trimmed, c.APP_ENV, microsoft), false);
  const lti = optional<LtiConfig>(ltiFrom(trimmed, c.APP_ENV), { provider: 'off' });

  return ok({
    databaseUrl: c.DATABASE_URL,
    appUrl: c.APP_URL.replace(/\/$/, ''),
    env: c.APP_ENV,
    billing:
      c.BILLING_PROVIDER === 'local'
        ? { provider: 'local', secret: c.LOCAL_BILLING_SECRET }
        : {
            provider: 'stripe',
            secretKey: c.STRIPE_SECRET_KEY,
            webhookSecret: c.STRIPE_WEBHOOK_SECRET,
          },
    google:
      c.GOOGLE_AUTH_PROVIDER === 'local'
        ? { provider: 'local', secret: c.LOCAL_GOOGLE_SECRET }
        : {
            provider: 'google',
            clientId: c.GOOGLE_CLIENT_ID,
            clientSecret: c.GOOGLE_CLIENT_SECRET,
          },
    classroom: classroom.value,
    canva,
    microsoft,
    microsoftTeams,
    lti,
    voice: voiceFrom(trimmed, c.APP_ENV),
    realtime: {
      url: c.REALTIME_URL.replace(/\/$/, ''),
      ticketSecret: c.REALTIME_TICKET_SECRET,
    },
    mail: mail.value,
    superAdminSetupKey: setupKeyFrom(env),
    leadsNotifyEmail: leadsNotifyFrom(env),
    ownerEmail: ownerFrom(env),
    inboundSecret:
      (env.RESEND_INBOUND_SECRET?.trim() ?? '') === ''
        ? null
        : (env.RESEND_INBOUND_SECRET?.trim() ?? null),
    businessCapCents: businessCapCents(env.BUSINESS_AI_MONTHLY_CAP_CENTS),
    warnings,
  });
}
