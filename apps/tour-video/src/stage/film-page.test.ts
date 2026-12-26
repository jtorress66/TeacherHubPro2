import { describe, expect, it } from 'vitest';
import { filmPage } from './film-page.ts';

describe('the film’s page', () => {
  const html = filmPage({
    scenes: [
      { html: '<p>first</p>', start: 0, seconds: 4 },
      { html: '<p>second</p>', start: 4, seconds: 5 },
    ],
    seconds: 9,
    skies: [
      { at: 0, sky: 'night' },
      { at: 3.4, sky: 'night' },
      { at: 5.7, sky: 'day' },
      { at: 9, sky: 'day' },
    ],
    hue: 26,
  });

  it('keeps a scene on stage while the next one arrives, in front of it', () => {
    expect(html).toContain('data-start="0.000" data-end="4.700"');
    expect(html).toContain('data-start="4.000" data-end="9.700"');
    expect(html.indexOf('second')).toBeLessThan(html.indexOf('first'));
  });

  it('turns the sky from one time of day to the next', () => {
    expect(html).toContain(
      '@keyframes sky-night{0.000%{opacity:1}37.778%{opacity:1}63.333%{opacity:0}',
    );
    expect(html).toContain('--hue:26');
  });

  it('draws any moment it is asked for', () => {
    expect(html).toContain('window.seek = (t)');
  });
});
