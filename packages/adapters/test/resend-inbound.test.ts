import { createHmac } from 'node:crypto';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  ResendReceivedMailReader,
  ResendWebhookVerifier,
  textFromHtml,
} from '../src/mail/resend-inbound.ts';

const key = Buffer.from('a test signing key, 32 bytes long');
const secret = `whsec_${key.toString('base64')}`;
const now = new Date('2026-12-06T12:00:00Z');
const timestamp = String(now.getTime() / 1000);

const sign = (id: string, stamp: string, payload: string, withKey = key) =>
  `v1,${createHmac('sha256', withKey).update(`${id}.${stamp}.${payload}`).digest('base64')}`;

const received = JSON.stringify({
  type: 'email.received',
  created_at: '2026-12-06T12:00:00.000Z',
  data: { email_id: 'email-123', from: 'ana@school.edu', subject: 'Hi' },
});

describe('ResendWebhookVerifier', () => {
  const verifier = new ResendWebhookVerifier(secret, () => now);

  it('accepts a signed "email received" notice and gives the email id', () => {
    const signature = sign('msg_1', timestamp, received);
    expect(
      verifier.verify(received, { id: 'msg_1', timestamp, signature: `v1,b2xk ${signature}` }),
    ).toEqual({ ok: true, value: { emailId: 'email-123' } });
  });

  it('accepts other signed notices as nothing to do', () => {
    const sent = JSON.stringify({ type: 'email.sent', data: { email_id: 'x' } });
    expect(
      verifier.verify(sent, { id: 'm', timestamp, signature: sign('m', timestamp, sent) }),
    ).toEqual({ ok: true, value: null });
  });

  it('refuses a wrong key, a changed body, a missing signature and an old notice', () => {
    const invalid = { ok: false, error: 'invalid' };
    const other = Buffer.from('another key entirely, 32 bytes!!');
    expect(
      verifier.verify(received, {
        id: 'm',
        timestamp,
        signature: sign('m', timestamp, received, other),
      }),
    ).toEqual(invalid);
    expect(
      verifier.verify(`${received} `, {
        id: 'm',
        timestamp,
        signature: sign('m', timestamp, received),
      }),
    ).toEqual(invalid);
    expect(verifier.verify(received, { id: 'm', timestamp, signature: '' })).toEqual(invalid);
    const old = String(now.getTime() / 1000 - 10 * 60);
    expect(
      verifier.verify(received, { id: 'm', timestamp: old, signature: sign('m', old, received) }),
    ).toEqual(invalid);
  });
});

const baseURL = 'https://resend.test';
const server = setupServer();
beforeAll(() => {
  server.listen();
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

describe('ResendReceivedMailReader', () => {
  const reader = new ResendReceivedMailReader({ apiKey: 're_test', baseURL });

  it('reads the email with the API key', async () => {
    let auth: string | null = null;
    server.use(
      http.get(`${baseURL}/emails/receiving/email-123`, ({ request }) => {
        auth = request.headers.get('authorization');
        return HttpResponse.json({
          object: 'email',
          id: 'email-123',
          from: 'Ana Ruiz <ana@school.edu>',
          to: ['inbox@x.resend.app'],
          subject: 'Pricing',
          text: 'How much?',
          html: '<p>How much?</p>',
          message_id: '<abc@mail.school.edu>',
          created_at: '2026-12-06T12:00:00.000Z',
        });
      }),
    );
    expect(await reader.read('email-123')).toEqual({
      ok: true,
      value: {
        from: 'Ana Ruiz <ana@school.edu>',
        subject: 'Pricing',
        text: 'How much?',
        messageId: '<abc@mail.school.edu>',
        receivedAt: new Date('2026-12-06T12:00:00.000Z'),
      },
    });
    expect(auth).toBe('Bearer re_test');
  });

  it('makes text from the HTML when the email has none', async () => {
    server.use(
      http.get(`${baseURL}/emails/receiving/e2`, () =>
        HttpResponse.json({
          from: 'ana@school.edu',
          subject: 'Hi',
          text: null,
          html: '<html><head><style>p{}</style></head><body><p>Hello &amp; thanks</p><p>Ana<br>Teacher</p></body></html>',
          message_id: null,
          created_at: '2026-12-06T12:00:00.000Z',
        }),
      ),
    );
    const read = await reader.read('e2');
    expect(read.ok && read.value.text).toBe('Hello & thanks\nAna\nTeacher');
  });

  it('logs why Resend refused, such as a key with sending access only', async () => {
    const lines: string[] = [];
    const logging = new ResendReceivedMailReader({
      apiKey: 're_test',
      baseURL,
      log: (line) => lines.push(line),
    });
    server.use(
      http.get(`${baseURL}/emails/receiving/locked`, () =>
        HttpResponse.json(
          {
            statusCode: 401,
            name: 'restricted_api_key',
            message: 'This API key is restricted to only send emails',
          },
          { status: 401 },
        ),
      ),
    );
    expect(await logging.read('locked')).toEqual({ ok: false, error: 'unavailable' });
    expect(lines).toEqual([
      'Reading a received email failed: 401 restricted_api_key: This API key is restricted to only send emails. The worker needs a Resend key with full access.\n',
    ]);
  });

  it('is not_found for an unknown email and unavailable when Resend is down', async () => {
    server.use(
      http.get(`${baseURL}/emails/receiving/gone`, () => new HttpResponse(null, { status: 404 })),
      http.get(`${baseURL}/emails/receiving/down`, () => new HttpResponse(null, { status: 503 })),
    );
    expect(await reader.read('gone')).toEqual({ ok: false, error: 'not_found' });
    expect(await reader.read('down')).toEqual({ ok: false, error: 'unavailable' });
  });
});

describe('textFromHtml', () => {
  it('keeps lines and decodes characters', () => {
    expect(textFromHtml('<div>Uno</div><div>Dos &lt;3 &#241;</div>')).toBe('Uno\nDos <3 ñ');
  });
});
