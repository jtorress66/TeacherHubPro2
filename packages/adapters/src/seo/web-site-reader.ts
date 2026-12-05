import { parse, type HTMLElement } from 'node-html-parser';
import {
  countWords,
  err,
  ok,
  type PageFacts,
  type PageRead,
  type Result,
  type SitemapError,
} from '@thp/domain';
import type { SiteReader } from '@thp/ports';

// Reads the public website as a search engine does: the sitemap's page addresses, then each
// page's HTML (title, description, headings, canonical, robots, language, images, words).

const timeoutMs = 20_000;
const userAgent = 'TeacherHubPro site audit (+https://teacherhubpro.com)';

export interface WebSiteReaderConfig {
  /** The site's address, e.g. `https://teacherhubpro.com`. */
  readonly siteUrl: string;
}

const decodeXml = (text: string): string =>
  text
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&amp;/gu, '&');

const attribute = (root: HTMLElement, selector: string, name: string): string | null => {
  const value = root.querySelector(selector)?.getAttribute(name)?.trim();
  return value === undefined || value === '' ? null : value;
};

/** A meta tag by name, ignoring the name's case (`ROBOTS` and `robots` are the same). */
const meta = (root: HTMLElement, name: string): string | null => {
  const tag = root
    .querySelectorAll('meta')
    .find((m) => m.getAttribute('name')?.toLowerCase() === name);
  const content = tag?.getAttribute('content')?.trim();
  return content === undefined || content === '' ? null : content;
};

const words = (root: HTMLElement): number => {
  const body = root.querySelector('body') ?? root;
  for (const hidden of body.querySelectorAll('script, style, noscript, template')) hidden.remove();
  return countWords(body.textContent);
};

function factsFrom(url: string, response: Response, html: string): PageFacts {
  const root = parse(html);
  const robots = `${meta(root, 'robots') ?? ''} ${response.headers.get('x-robots-tag') ?? ''}`;
  const title = root.querySelector('title')?.text.trim();
  return {
    url,
    status: response.status,
    redirected: response.redirected,
    title: title === undefined || title === '' ? null : title,
    description: meta(root, 'description'),
    h1Count: root.querySelectorAll('h1').length,
    canonical: attribute(root, 'link[rel="canonical"]', 'href'),
    noindex: /\b(?:noindex|none)\b/iu.test(robots),
    lang: attribute(root, 'html', 'lang'),
    imagesWithoutAlt: root.querySelectorAll('img').filter((img) => !img.hasAttribute('alt')).length,
    words: words(root),
  };
}

const failedPage = (url: string, response: Response): PageFacts => ({
  url,
  status: response.status,
  redirected: response.redirected,
  title: null,
  description: null,
  h1Count: 0,
  canonical: null,
  noindex: false,
  lang: null,
  imagesWithoutAlt: 0,
  words: 0,
});

export class WebSiteReader implements SiteReader {
  readonly sample = false;
  readonly siteUrl: string;

  constructor(config: WebSiteReaderConfig) {
    this.siteUrl = config.siteUrl.replace(/\/+$/u, '');
  }

  async pageUrls(): Promise<Result<readonly string[], SitemapError>> {
    const response = await this.get(`${this.siteUrl}/sitemap.xml`);
    if (!response?.ok) return err('unavailable');
    const xml = await response.text().catch(() => null);
    if (xml === null) return err('unavailable');
    const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gu)]
      .map((match) => decodeXml(match[1] ?? ''))
      .filter((url) => url === this.siteUrl || url.startsWith(`${this.siteUrl}/`));
    return ok(urls);
  }

  async readPage(url: string): Promise<PageRead> {
    const response = await this.get(url);
    if (response === null) return { ok: false, error: 'unreachable', url };
    if (!response.ok) return { ok: true, value: failedPage(url, response) };
    const html = await response.text().catch(() => null);
    if (html === null) return { ok: false, error: 'unreachable', url };
    return { ok: true, value: factsFrom(url, response, html) };
  }

  private async get(url: string): Promise<Response | null> {
    try {
      return await fetch(url, {
        headers: { 'user-agent': userAgent },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      return null;
    }
  }
}
