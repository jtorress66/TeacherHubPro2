import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AnthropicWebSearchClient } from '../src/ai/anthropic-web-search.ts';
import { LocalWebSearchClient } from '../src/ai/local-web-search.ts';

const baseURL = 'https://claude.test';
const endpoint = `${baseURL}/v1/messages`;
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

const client = () => new AnthropicWebSearchClient({ apiKey: 'sk-test', baseURL, maxRetries: 0 });

const request = {
  system: 'Check the facts.',
  prompt: 'Topic: Photosynthesis',
  allowedDomains: ['si.edu', 'nasa.gov'],
  maxSearches: 2,
  maxTokens: 1500,
};

/** A recorded reply: a search, its results, cited text, then the JSON. */
const reply = {
  id: 'msg_1',
  type: 'message',
  role: 'assistant',
  model: 'claude-sonnet-5-5',
  stop_reason: 'end_turn',
  stop_sequence: null,
  content: [
    {
      type: 'server_tool_use',
      id: 'srvtoolu_1',
      name: 'web_search',
      input: { query: 'photosynthesis for kids' },
    },
    {
      type: 'web_search_tool_result',
      tool_use_id: 'srvtoolu_1',
      content: [
        {
          type: 'web_search_result',
          url: 'https://www.si.edu/science/photosynthesis',
          title: 'Photosynthesis | Smithsonian',
          encrypted_content: 'x',
          page_age: null,
        },
      ],
    },
    {
      type: 'text',
      text: 'Plants make food from sunlight.',
      citations: [
        {
          type: 'web_search_result_location',
          url: 'https://www.si.edu/science/photosynthesis',
          title: 'Photosynthesis | Smithsonian',
          cited_text: 'Photosynthesis is the process…',
          encrypted_index: 'y',
        },
      ],
    },
    { type: 'text', text: '{"unconfirmed": ["Plants eat soil."]}' },
  ],
  usage: {
    input_tokens: 9000,
    output_tokens: 300,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 0,
    server_tool_use: { web_search_requests: 1, web_fetch_requests: 0 },
  },
};

describe('AnthropicWebSearchClient', () => {
  it('asks Claude with the web search tool limited to the allowed sites and searches', async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(endpoint, async ({ request: sent }) => {
        body = (await sent.json()) as Record<string, unknown>;
        return HttpResponse.json(reply);
      }),
    );

    const found = await client().search(request);

    expect(body.tools).toEqual([
      {
        type: 'web_search_20260209',
        name: 'web_search',
        allowed_domains: ['si.edu', 'nasa.gov'],
        max_uses: 2,
        allowed_callers: ['direct'],
      },
    ]);
    expect(found).toEqual({
      ok: true,
      value: {
        text: 'Plants make food from sunlight.{"unconfirmed": ["Plants eat soil."]}',
        citations: [
          {
            url: 'https://www.si.edu/science/photosynthesis',
            title: 'Photosynthesis | Smithsonian',
          },
        ],
        results: [
          {
            url: 'https://www.si.edu/science/photosynthesis',
            title: 'Photosynthesis | Smithsonian',
          },
        ],
        searches: 1,
        stopReason: 'end',
        usage: { inputTokens: 9000, outputTokens: 300, cacheReadTokens: 0, cacheWriteTokens: 0 },
      },
    });
  });

  it('skips a search that failed, keeping the pages other searches returned', async () => {
    server.use(
      http.post(endpoint, () =>
        HttpResponse.json({
          ...reply,
          content: [
            {
              type: 'web_search_tool_result',
              tool_use_id: 'srvtoolu_0',
              content: { type: 'web_search_tool_result_error', error_code: 'too_many_requests' },
            },
            ...reply.content,
          ],
        }),
      ),
    );
    const found = await client().search(request);
    expect(found.ok && found.value.results).toEqual([
      {
        url: 'https://www.si.edu/science/photosynthesis',
        title: 'Photosynthesis | Smithsonian',
      },
    ]);
  });

  it('reports a refusal, a rate limit, a bad request and an outage as codes', async () => {
    server.use(http.post(endpoint, () => HttpResponse.json({ ...reply, stop_reason: 'refusal' })));
    expect(await client().search(request)).toEqual({ ok: false, error: { code: 'refused' } });
    for (const [status, code] of [
      [429, 'rate_limited'],
      [400, 'invalid_request'],
      [529, 'unavailable'],
    ] as const) {
      server.use(
        http.post(endpoint, () =>
          HttpResponse.json({ type: 'error', error: { type: 'x', message: 'x' } }, { status }),
        ),
      );
      expect(await client().search(request)).toEqual({
        ok: false,
        error: { code, detail: `${String(status)} x: x` },
      });
    }
  });

  it('searches again without the sites that block the search, once', async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(endpoint, async ({ request: call }) => {
        const body = (await call.json()) as { tools: { allowed_domains: string[] }[] };
        sent.push(body.tools[0]?.allowed_domains);
        if (sent.length === 1) {
          return HttpResponse.json(
            {
              type: 'error',
              error: {
                type: 'invalid_request_error',
                message:
                  "The following domains are not accessible to our user agent: ['si.edu']. Read more: https://support.anthropic.com/x",
              },
            },
            { status: 400 },
          );
        }
        return HttpResponse.json(reply);
      }),
    );
    const found = await client().search(request);
    expect(found.ok).toBe(true);
    expect(sent).toEqual([['si.edu', 'nasa.gov'], ['nasa.gov']]);
  });

  it('gives up when every allowed site blocks the search', async () => {
    let calls = 0;
    server.use(
      http.post(endpoint, () => {
        calls += 1;
        return HttpResponse.json(
          {
            type: 'error',
            error: {
              type: 'invalid_request_error',
              message:
                "The following domains are not accessible to our user agent: ['si.edu', 'nasa.gov'].",
            },
          },
          { status: 400 },
        );
      }),
    );
    const failed = await client().search(request);
    expect(failed.ok).toBe(false);
    expect(calls).toBe(1);
  });

  it('says what the service answered, for the log, without anything from the request', async () => {
    server.use(
      http.post(endpoint, () =>
        HttpResponse.json(
          {
            type: 'error',
            error: { type: 'invalid_request_error', message: 'Web search is not enabled.' },
          },
          { status: 400 },
        ),
      ),
    );
    const failed = await client().search(request);
    expect(failed).toEqual({
      ok: false,
      error: {
        code: 'invalid_request',
        detail: '400 invalid_request_error: Web search is not enabled.',
      },
    });
    expect(JSON.stringify(failed)).not.toContain(request.prompt);
  });
});

describe('LocalWebSearchClient', () => {
  it('prefers the encyclopedia and the lesson site that fit any school topic', async () => {
    const found = await new LocalWebSearchClient().search({
      ...request,
      prompt: 'Topic: Fractions on a number line',
      allowedDomains: ['nasa.gov', 'noaa.gov', 'si.edu', 'khanacademy.org'],
    });
    expect(found.ok && found.value.citations).toEqual([
      {
        url: 'https://www.si.edu/fractions-on-a-number-line',
        title: 'Fractions on a number line | Smithsonian',
      },
      {
        url: 'https://www.khanacademy.org/fractions-on-a-number-line',
        title: 'Fractions on a number line | Khan Academy',
      },
    ]);
  });

  it('cites two pages about the topic on the first allowed sites, for free', async () => {
    const found = await new LocalWebSearchClient().search(request);
    expect(found).toEqual({
      ok: true,
      value: {
        text: '{"unconfirmed": []}',
        citations: [
          {
            url: 'https://www.si.edu/photosynthesis',
            title: 'Photosynthesis | Smithsonian',
          },
          { url: 'https://www.nasa.gov/photosynthesis', title: 'Photosynthesis | nasa.gov' },
        ],
        results: [
          {
            url: 'https://www.si.edu/photosynthesis',
            title: 'Photosynthesis | Smithsonian',
          },
          { url: 'https://www.nasa.gov/photosynthesis', title: 'Photosynthesis | nasa.gov' },
        ],
        searches: 1,
        stopReason: 'end',
      },
    });
  });
});
