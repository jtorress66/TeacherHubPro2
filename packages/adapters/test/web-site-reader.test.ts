import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { SiteReader } from '@thp/ports';
import { siteReaderContract } from '@thp/testing';
import { WebSiteReader } from '../src/seo/web-site-reader.ts';

// Recorded shapes: the site's own sitemap.xml (as Next.js writes it, with language alternates)
// and its pages' HTML. Nothing leaves the machine.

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

const site = 'https://teacherhubpro.com';

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>${site}/en</loc>
<xhtml:link rel="alternate" hreflang="es" href="${site}/es" />
</url>
<url>
<loc>${site}/en/blog/plans-&amp;-grades</loc>
<lastmod>2026-12-01T10:00:00.000Z</lastmod>
</url>
<url>
<loc>https://elsewhere.example/en</loc>
</url>
</urlset>`;

const home = `<!DOCTYPE html><html lang="en"><head>
<title>TeacherHubPro: the AI workspace for teachers &amp; schools</title>
<meta name="description" content="Plan lessons, take attendance and grade in one place.">
<link rel="canonical" href="${site}/en">
<script>window.words = 'these are not counted';</script>
<style>.x { color: red }</style>
</head><body>
<h1>Plan a week in one sitting</h1>
<p>Lesson plans, slides and worksheets for every class.</p>
<img src="/a.png" alt="A lesson plan"><img src="/b.png" alt=""><img src="/c.png">
</body></html>`;

const hidden = `<html><head><title>Old</title><meta name="ROBOTS" content="noindex, follow"></head>
<body><h1>One</h1><h1>Two</h1></body></html>`;

const reader = () => new WebSiteReader({ siteUrl: `${site}/` });

beforeEach(() => {
  server.use(
    http.get(`${site}/sitemap.xml`, () =>
      HttpResponse.text(sitemap, { headers: { 'content-type': 'application/xml' } }),
    ),
    http.get(`${site}/en`, () => HttpResponse.html(home)),
    http.get(`${site}/en/hidden`, () => HttpResponse.html(hidden)),
    http.get(`${site}/en/header-hidden`, () =>
      HttpResponse.html(home, { headers: { 'x-robots-tag': 'noindex' } }),
    ),
    http.get(`${site}/en/moved`, () =>
      HttpResponse.text('', { status: 308, headers: { location: `${site}/en` } }),
    ),
    http.get(`${site}/en/gone`, () => HttpResponse.html('<h1>Not found</h1>', { status: 404 })),
    http.get(`${site}/en/down`, () => HttpResponse.error()),
  );
});

siteReaderContract('WebSiteReader', reader, `${site}/en/down`);

describe('WebSiteReader', () => {
  it('lists the sitemap’s own pages in order, without language alternates or other sites', async () => {
    const source: SiteReader = reader();
    expect(source.siteUrl).toBe(site);
    expect(await source.pageUrls()).toEqual({
      ok: true,
      value: [`${site}/en`, `${site}/en/blog/plans-&-grades`],
    });
  });

  it('says the sitemap is unavailable when it does not load', async () => {
    server.use(http.get(`${site}/sitemap.xml`, () => new HttpResponse(null, { status: 503 })));
    expect(await reader().pageUrls()).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.get(`${site}/sitemap.xml`, () => HttpResponse.error()));
    expect(await reader().pageUrls()).toEqual({ ok: false, error: 'unavailable' });
  });

  it('reads the title, description, headings, canonical, language, images and visible words', async () => {
    expect(await reader().readPage(`${site}/en`)).toEqual({
      ok: true,
      value: {
        url: `${site}/en`,
        status: 200,
        redirected: false,
        title: 'TeacherHubPro: the AI workspace for teachers & schools',
        description: 'Plan lessons, take attendance and grade in one place.',
        h1Count: 1,
        canonical: `${site}/en`,
        noindex: false,
        lang: 'en',
        imagesWithoutAlt: 1,
        words: 14,
      },
    });
  });

  it('sees a page hidden from search by a robots tag or header', async () => {
    const tag = await reader().readPage(`${site}/en/hidden`);
    expect(tag.ok && tag.value).toMatchObject({
      noindex: true,
      h1Count: 2,
      lang: null,
      description: null,
      canonical: null,
    });
    const header = await reader().readPage(`${site}/en/header-hidden`);
    expect(header.ok && header.value.noindex).toBe(true);
  });

  it('notes a redirect and an error status', async () => {
    const moved = await reader().readPage(`${site}/en/moved`);
    expect(moved.ok && moved.value).toMatchObject({ url: `${site}/en/moved`, redirected: true });
    const gone = await reader().readPage(`${site}/en/gone`);
    expect(gone.ok && gone.value).toMatchObject({ status: 404 });
  });
});
