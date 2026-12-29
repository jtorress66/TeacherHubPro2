import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PictureMakerError } from '@thp/ports';
import { pictureMakerContract } from '@thp/testing';
import { LocalPictureMaker } from '../src/ai/local-picture-maker.ts';
import { UnavailablePictureMaker } from '../src/ai/unavailable-picture-maker.ts';
import { OpenAiPictureMaker } from '../src/ai/openai-picture-maker.ts';

const baseURL = 'https://openai.test/v1';
const endpoint = `${baseURL}/images/generations`;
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

/** A recorded reply: the start of a JPEG file, encoded as the service sends it. */
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const reply = (b64: string) => HttpResponse.json({ created: 1, data: [{ b64_json: b64 }] });

const failures: Readonly<Record<PictureMakerError['code'], [number, string | null]>> = {
  refused: [400, 'moderation_blocked'],
  rate_limited: [429, null],
  unavailable: [503, null],
  invalid_request: [400, 'invalid_value'],
};

const client = () => new OpenAiPictureMaker({ apiKey: 'test-key', baseURL, maxRetries: 0 });

pictureMakerContract('OpenAiPictureMaker', {
  working: () => {
    server.use(http.post(endpoint, () => reply(jpeg.toString('base64'))));
    return client();
  },
  failing: (code) => {
    const [status, reason] = failures[code];
    server.use(
      http.post(endpoint, () =>
        HttpResponse.json({ error: { message: 'recorded', code: reason } }, { status }),
      ),
    );
    return client();
  },
});

pictureMakerContract('LocalPictureMaker', {
  working: () => new LocalPictureMaker(),
  failing: (code) => new LocalPictureMaker(code),
});

it('draws nothing on a live site without a picture service', async () => {
  expect(await new UnavailablePictureMaker().draw()).toEqual({
    ok: false,
    error: { code: 'unavailable' },
  });
});

describe('OpenAiPictureMaker', () => {
  it('asks for one small picture without words, with the normal safety filter', async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(endpoint, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return reply(jpeg.toString('base64'));
      }),
    );

    const drawn = await client().draw({ scene: 'A market with fruit stands' });

    expect(sent).toMatchObject({
      model: 'gpt-image-2.5-flare',
      n: 1,
      quality: 'medium',
      output_format: 'jpeg',
      moderation: 'auto',
    });
    expect(sent.prompt).toContain('Scene: A market with fruit stands');
    expect(sent.prompt).toContain('no text, letters, numbers');
    expect(sent.prompt).toContain('Nobody real');
    expect(drawn).toEqual({
      ok: true,
      value: { bytes: new Uint8Array(jpeg), contentType: 'image/jpeg' },
    });
  });

  it('fails rather than keep something that is not a picture', async () => {
    server.use(http.post(endpoint, () => reply(Buffer.from('hello').toString('base64'))));
    expect(await client().draw({ scene: 'x' })).toEqual({
      ok: false,
      error: { code: 'unavailable' },
    });
    server.use(http.post(endpoint, () => HttpResponse.json({ created: 1, data: [] })));
    expect((await client().draw({ scene: 'x' })).ok).toBe(false);
  });
});
