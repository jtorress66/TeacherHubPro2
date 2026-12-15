import { describe, expect, it } from 'vitest';
import {
  isTrustedSourceUrl,
  sourceCacheKey,
  sourcesLeftThisMonth,
  trustedSourceDomains,
  trustedSources,
} from './sources.ts';

describe('isTrustedSourceUrl', () => {
  it('accepts the approved sites and their subdomains, over https', () => {
    expect(isTrustedSourceUrl('https://www.ck12.org/science/photosynthesis')).toBe(true);
    expect(isTrustedSourceUrl('https://climate.nasa.gov/evidence/')).toBe(true);
    expect(isTrustedSourceUrl('https://www.khanacademy.org/science/biology')).toBe(true);
  });

  it('refuses other sites, look-alikes and anything not https', () => {
    expect(isTrustedSourceUrl('https://www.example.com/photosynthesis')).toBe(false);
    expect(isTrustedSourceUrl('https://ck12.org.evil.example/page')).toBe(false);
    expect(isTrustedSourceUrl('https://notnasa.gov/page')).toBe(false);
    expect(isTrustedSourceUrl('http://www.ck12.org/page')).toBe(false);
    expect(isTrustedSourceUrl('not a url')).toBe(false);
  });

  // On 2026-12-15 Anthropic's search refused every request listing britannica.com: the site
  // blocks its crawler, so naming it failed "Add sources" for everyone.
  it("leaves out sites that block Anthropic's search", () => {
    expect(trustedSourceDomains).not.toContain('britannica.com');
  });

  it('offers many sites, within the 64 the search tool accepts, each once', () => {
    expect(trustedSourceDomains.length).toBeGreaterThanOrEqual(50);
    expect(trustedSourceDomains.length).toBeLessThanOrEqual(64);
    expect(new Set(trustedSourceDomains).size).toBe(trustedSourceDomains.length);
  });

  it('lists only plain domain names, which the search tool accepts', () => {
    for (const domain of trustedSourceDomains) expect(domain).toMatch(/^[a-z0-9.-]+\.[a-z]+$/u);
  });
});

describe('trustedSources', () => {
  it('keeps trusted links once each, at most six, with a site name and a title', () => {
    const found = trustedSources([
      { url: 'https://www.ck12.org/science/photosynthesis', title: 'Photosynthesis' },
      { url: 'https://www.ck12.org/science/photosynthesis', title: 'Again' },
      { url: 'https://www.example.com/x', title: 'Not trusted' },
      { url: 'https://www.nasa.gov/plants', title: '' },
      ...Array.from({ length: 8 }, (_, i) => ({
        url: `https://www.khanacademy.org/page-${String(i)}`,
        title: `Page ${String(i)}`,
      })),
    ]);
    expect(found).toHaveLength(6);
    expect(found[0]).toEqual({
      url: 'https://www.ck12.org/science/photosynthesis',
      title: 'Photosynthesis',
      site: 'ck12.org',
    });
    expect(found[1]).toEqual({
      url: 'https://www.nasa.gov/plants',
      title: 'nasa.gov',
      site: 'nasa.gov',
    });
  });

  const titleOf = (title: string) =>
    trustedSources([{ url: 'https://ssec.si.edu/page', title }])[0]?.title;

  it('drops a site section prefix such as "Standards::" from a title', () => {
    expect(titleOf('Standards:: Weather and Climate Basics')).toBe('Weather and Climate Basics');
    expect(titleOf('Standards::Science::Ecosystems for kids')).toBe('Ecosystems for kids');
  });

  it('keeps only a section name when nothing else is left of the title', () => {
    expect(titleOf('Standards::')).toBe('Standards');
    expect(titleOf('::')).toBe('si.edu');
  });

  it('collapses runs of spaces and line breaks in a title', () => {
    expect(titleOf('  Plate\n  tectonics   explained ')).toBe('Plate tectonics explained');
  });

  it('shortens a long title at a word break, ending it with an ellipsis', () => {
    const long = `${'Fractions on a number line '.repeat(8)}end`;
    const title = titleOf(long) ?? '';
    expect(title.length).toBeLessThanOrEqual(120);
    expect(title.endsWith('…')).toBe(true);
    const kept = title.slice(0, -1);
    expect(long.startsWith(kept)).toBe(true);
    expect(long[kept.length]).toBe(' ');
  });

  it('cuts a long title with no spaces at the limit', () => {
    expect(titleOf('x'.repeat(300))).toBe(`${'x'.repeat(119)}…`);
  });
});

describe('sourceCacheKey', () => {
  it('is the same for the same topic whatever its case, spacing or accents', () => {
    const key = sourceCacheKey({
      topic: '  La Fotosíntesis ',
      subject: 'science',
      grade: '4',
      language: 'es',
      type: 'worksheet',
    });
    expect(
      sourceCacheKey({
        topic: 'la   fotosintesis',
        subject: 'science',
        grade: '4',
        language: 'es',
        type: 'worksheet',
      }),
    ).toBe(key);
    expect(
      sourceCacheKey({
        topic: 'la fotosintesis',
        subject: 'science',
        grade: '5',
        language: 'es',
        type: 'worksheet',
      }),
    ).not.toBe(key);
  });
});

describe('sourcesLeftThisMonth', () => {
  it('counts down from the monthly allowance, never below zero', () => {
    expect(sourcesLeftThisMonth(0)).toBe(20);
    expect(sourcesLeftThisMonth(19)).toBe(1);
    expect(sourcesLeftThisMonth(25)).toBe(0);
  });
});
