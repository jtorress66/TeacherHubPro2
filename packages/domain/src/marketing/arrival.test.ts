import { describe, expect, it } from 'vitest';
import { arrivalFrom, decodeArrival, encodeArrival, type Arrival } from './arrival.ts';

const own = 'teacherhubpro.com';
const visit = (
  overrides: Partial<Parameters<typeof arrivalFrom>[0]> = {},
): Parameters<typeof arrivalFrom>[0] => ({
  referrer: null,
  ownHost: own,
  path: '/en',
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  ...overrides,
});

describe('arrivalFrom', () => {
  it('names the search engine, social network or AI chat a visitor came from', () => {
    const cases: [string, Arrival['channel']][] = [
      ['https://www.google.com/', 'google'],
      ['https://www.google.com.pr/', 'google'],
      ['https://www.bing.com/search?q=x', 'bing'],
      ['https://duckduckgo.com/', 'other_search'],
      ['https://search.yahoo.com/', 'other_search'],
      ['https://chatgpt.com/', 'ai_chat'],
      ['https://gemini.google.com/', 'ai_chat'],
      ['https://www.perplexity.ai/', 'ai_chat'],
      ['https://www.linkedin.com/feed/', 'linkedin'],
      ['https://lnkd.in/abc', 'linkedin'],
      ['https://www.youtube.com/watch?v=1', 'youtube'],
      ['https://youtu.be/1', 'youtube'],
      ['https://l.facebook.com/', 'facebook'],
      ['https://www.instagram.com/', 'instagram'],
      ['https://t.co/abc', 'x'],
      ['https://mail.google.com/', 'email'],
      ['https://outlook.live.com/', 'email'],
    ];
    for (const [referrer, channel] of cases) {
      expect(arrivalFrom(visit({ referrer })).channel, referrer).toBe(channel);
    }
  });

  it('keeps the address of another website that linked to us, and nothing else from it', () => {
    expect(arrivalFrom(visit({ referrer: 'https://www.edutopia.org/article/ai?x=1' }))).toEqual({
      channel: 'other_site',
      site: 'edutopia.org',
      campaign: null,
      landing: '/en',
    });
  });

  it('counts no referrer, or our own pages, as typed in directly', () => {
    expect(arrivalFrom(visit()).channel).toBe('direct');
    expect(arrivalFrom(visit({ referrer: 'https://teacherhubpro.com/en/blog' })).channel).toBe(
      'direct',
    );
    expect(arrivalFrom(visit({ referrer: 'not a url' })).channel).toBe('direct');
  });

  it('trusts the campaign tags on a shared link over the referrer', () => {
    const tagged = arrivalFrom(
      visit({
        referrer: 'https://www.google.com/',
        utmSource: 'LinkedIn',
        utmCampaign: 'December launch',
        path: '/es/pricing',
      }),
    );
    expect(tagged).toEqual({
      channel: 'linkedin',
      site: null,
      campaign: 'December launch',
      landing: '/es/pricing',
    });
    expect(arrivalFrom(visit({ utmSource: 'newsletter', utmMedium: 'email' })).channel).toBe(
      'email',
    );
    expect(arrivalFrom(visit({ utmSource: 'fb' })).channel).toBe('facebook');
    expect(arrivalFrom(visit({ utmSource: 'school-fair', utmCampaign: 'flyer' }))).toEqual({
      channel: 'campaign',
      site: 'school-fair',
      campaign: 'flyer',
      landing: '/en',
    });
  });

  it('keeps every part short', () => {
    const long = 'x'.repeat(500);
    const arrival = arrivalFrom(visit({ utmSource: long, utmCampaign: long, path: `/${long}` }));
    expect(arrival.site?.length).toBe(80);
    expect(arrival.campaign?.length).toBe(80);
    expect(arrival.landing.length).toBe(200);
  });
});

describe('encodeArrival and decodeArrival', () => {
  it('reads back what it wrote, and refuses anything else', () => {
    const arrival: Arrival = {
      channel: 'linkedin',
      site: null,
      campaign: 'Lanzamiento ñ',
      landing: '/es',
    };
    expect(decodeArrival(encodeArrival(arrival))).toEqual(arrival);
    expect(decodeArrival(undefined)).toBeNull();
    expect(decodeArrival('nonsense')).toBeNull();
    expect(decodeArrival(encodeURIComponent('{"channel":"spaceship","landing":"/"}'))).toBeNull();
    expect(decodeArrival(encodeURIComponent('{"channel":"google"}'))).toBeNull();
    expect(
      decodeArrival(
        encodeURIComponent(JSON.stringify({ channel: 'google', landing: 'x'.repeat(900) })),
      ),
    ).toEqual({ channel: 'google', site: null, campaign: null, landing: 'x'.repeat(200) });
  });
});
