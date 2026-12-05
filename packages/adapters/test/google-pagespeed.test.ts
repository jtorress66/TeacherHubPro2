import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PageSpeedSource } from '@thp/ports';
import { pageSpeedSourceContract } from '@thp/testing';
import { GooglePageSpeed } from '../src/seo/google-pagespeed.ts';

// Recorded shapes: PageSpeed Insights API v5 (runPagespeed), trimmed to the fields read, and its
// error bodies for a bad key, an API not turned on and a page Lighthouse could not load.
// Nothing calls Google.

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

const api = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const page = 'https://teacherhubpro.com/en';

const result = {
  id: page,
  lighthouseResult: {
    requestedUrl: page,
    categories: {
      performance: { id: 'performance', score: 0.87 },
      seo: { id: 'seo', score: 0.92 },
    },
    audits: {
      'largest-contentful-paint': { id: 'largest-contentful-paint', numericValue: 2412.6 },
      'cumulative-layout-shift': { id: 'cumulative-layout-shift', numericValue: 0.0312 },
    },
  },
};

const googleError = (code: number, status: string, message: string) =>
  HttpResponse.json({ error: { code, message, status } }, { status: code });

const asked: URL[] = [];
const answering = (reply: () => Response) =>
  http.get(api, ({ request }) => {
    asked.push(new URL(request.url));
    return reply();
  });

const source = (apiKey = 'good-key'): PageSpeedSource => new GooglePageSpeed({ apiKey });

pageSpeedSourceContract(
  'GooglePageSpeed',
  () => {
    server.use(answering(() => HttpResponse.json(result)));
    return source();
  },
  () => {
    server.use(
      answering(() =>
        googleError(400, 'INVALID_ARGUMENT', 'API key not valid. Please pass a valid API key.'),
      ),
    );
    return source('bad-key');
  },
);

describe('GooglePageSpeed', () => {
  it('asks for the phone check of performance and SEO with the key, and rounds the numbers', async () => {
    asked.length = 0;
    server.use(answering(() => HttpResponse.json(result)));
    expect(await source().check(page)).toEqual({
      ok: true,
      value: { performance: 87, seo: 92, lcpMs: 2413, cls: 0.031 },
    });
    const [url] = asked;
    expect(url?.searchParams.get('url')).toBe(page);
    expect(url?.searchParams.get('strategy')).toBe('mobile');
    expect(url?.searchParams.getAll('category')).toEqual(['PERFORMANCE', 'SEO']);
    expect(url?.searchParams.get('key')).toBe('good-key');
  });

  it('says the key was refused when the API is not turned on for the project', async () => {
    server.use(
      answering(() =>
        googleError(
          403,
          'PERMISSION_DENIED',
          'PageSpeed Insights API has not been used in project 1',
        ),
      ),
    );
    expect(await source().check(page)).toEqual({ ok: false, error: 'unauthorized' });
  });

  it('says the service did not answer for a page it could not load, a quota or a network error', async () => {
    server.use(
      answering(() =>
        googleError(500, 'INTERNAL', 'Lighthouse returned error: FAILED_DOCUMENT_REQUEST.'),
      ),
    );
    expect(await source().check(page)).toEqual({ ok: false, error: 'unavailable' });
    server.use(answering(() => googleError(429, 'RESOURCE_EXHAUSTED', 'Quota exceeded')));
    expect(await source().check(page)).toEqual({ ok: false, error: 'unavailable' });
    server.use(answering(() => HttpResponse.error()));
    expect(await source().check(page)).toEqual({ ok: false, error: 'unavailable' });
  });

  it('says the service did not answer when Lighthouse gave no score', async () => {
    server.use(
      answering(() =>
        HttpResponse.json({
          ...result,
          lighthouseResult: {
            ...result.lighthouseResult,
            categories: { ...result.lighthouseResult.categories, performance: { score: null } },
          },
        }),
      ),
    );
    expect(await source().check(page)).toEqual({ ok: false, error: 'unavailable' });
  });
});
