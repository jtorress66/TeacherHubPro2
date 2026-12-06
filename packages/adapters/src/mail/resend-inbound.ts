import { createHmac, timingSafeEqual } from 'node:crypto';
import { err, ok, type Result } from '@thp/domain';
import type {
  InboundMailVerifier,
  InboundSignature,
  ReceivedMail,
  ReceivedMailReader,
} from '@thp/ports';
import { reasonOf } from './resend-mailer.ts';

/** Notices older or newer than this are refused, so a captured one cannot be replayed later. */
const toleranceSeconds = 5 * 60;

/**
 * Checks Resend's webhook signatures (Svix): an HMAC-SHA256 of "id.timestamp.body" with the
 * webhook's signing secret ("whsec_…"), in the `svix-signature` header as "v1,<base64>".
 */
export class ResendWebhookVerifier implements InboundMailVerifier {
  private readonly key: Buffer;

  constructor(
    secret: string,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.key = Buffer.from(secret.trim().replace(/^whsec_/u, ''), 'base64');
  }

  verify(
    payload: string,
    signature: InboundSignature,
  ): Result<{ readonly emailId: string } | null, 'invalid'> {
    const sentAt = Number(signature.timestamp);
    const age = Math.abs(this.now().getTime() / 1000 - sentAt);
    if (!Number.isFinite(sentAt) || age > toleranceSeconds || this.key.length === 0) {
      return err('invalid');
    }
    const expected = createHmac('sha256', this.key)
      .update(`${signature.id}.${signature.timestamp}.${payload}`)
      .digest();
    const matches = signature.signature.split(' ').some((entry) => {
      const [version, value] = entry.split(',');
      if (version !== 'v1' || value === undefined) return false;
      const given = Buffer.from(value, 'base64');
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
    if (!matches) return err('invalid');
    return ok(emailIdOf(payload));
  }
}

function emailIdOf(payload: string): { readonly emailId: string } | null {
  let notice: unknown;
  try {
    notice = JSON.parse(payload);
  } catch {
    return null;
  }
  const { type, data } = (notice ?? {}) as { type?: unknown; data?: { email_id?: unknown } };
  return type === 'email.received' && typeof data?.email_id === 'string' && data.email_id !== ''
    ? { emailId: data.email_id }
    : null;
}

const entities: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Plain text from an email's HTML, for emails that have no text part. */
export function textFromHtml(html: string): string {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/giu, '')
    .replace(/<br\s*\/?>/giu, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/giu, '\n')
    .replace(/<[^>]+>/gu, '')
    .replace(/&(#\d+|[a-z]+);/giu, (whole, name: string) =>
      name.startsWith('#')
        ? String.fromCodePoint(Number(name.slice(1)))
        : (entities[name.toLowerCase()] ?? whole),
    )
    .replace(/[ \t]+\n/gu, '\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim();
}

const field = (body: Record<string, unknown>, key: string): string | null =>
  typeof body[key] === 'string' ? body[key] : null;

/** Reads a received email's content through Resend's official API. */
export class ResendReceivedMailReader implements ReceivedMailReader {
  private readonly baseURL: string;

  constructor(
    private readonly config: {
      readonly apiKey: string;
      readonly baseURL?: string;
      /** Gets one line when Resend refuses or fails, with its reason; never the email. */
      readonly log?: (line: string) => void;
    },
  ) {
    this.baseURL = config.baseURL ?? 'https://api.resend.com';
  }

  async read(emailId: string): Promise<Result<ReceivedMail, 'not_found' | 'unavailable'>> {
    let response: Response;
    try {
      response = await fetch(`${this.baseURL}/emails/receiving/${encodeURIComponent(emailId)}`, {
        headers: { authorization: `Bearer ${this.config.apiKey}` },
      });
    } catch {
      return err('unavailable');
    }
    if (response.status === 404) return err('not_found');
    if (!response.ok) {
      const reason = await reasonOf(response);
      const hint =
        response.status === 401 || response.status === 403
          ? ' The worker needs a Resend key with full access.'
          : '';
      this.config.log?.(`Reading a received email failed: ${reason}.${hint}\n`);
      return err('unavailable');
    }
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (body === null) return err('unavailable');
    const from = field(body, 'from');
    if (from === null) return err('not_found');
    const text = field(body, 'text');
    const html = field(body, 'html');
    const created = new Date(field(body, 'created_at') ?? '');
    return ok({
      from,
      subject: field(body, 'subject') ?? '',
      text: text !== null && text.trim() !== '' ? text : textFromHtml(html ?? ''),
      messageId: field(body, 'message_id'),
      receivedAt: Number.isNaN(created.getTime()) ? new Date() : created,
    });
  }
}
