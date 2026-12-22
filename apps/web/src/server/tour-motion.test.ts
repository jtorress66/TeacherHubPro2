import { describe, expect, it } from 'vitest';
import {
  accentParts,
  cardScene,
  motionFrames,
  motionSeconds,
  panelView,
  screenScene,
  sceneTheme,
} from './tour-motion.ts';

describe('the tour videos’ moving scenes', () => {
  it('animate for a second and a half, thirty frames a second', () => {
    expect(motionSeconds).toBe(1.5);
    expect(motionFrames).toBe(45);
  });

  it('put the last two words of a headline in the accent pill', () => {
    expect(accentParts('Take attendance in seconds', 'en')).toEqual({
      lead: 'Take attendance',
      accent: 'in seconds',
    });
    expect(accentParts('Tome la asistencia en segundos', 'es')).toEqual({
      lead: 'Tome la asistencia',
      accent: 'en segundos',
    });
  });

  it('keep the punctuation that ends a headline inside the pill', () => {
    expect(accentParts('What did my class misunderstand?', 'en')).toEqual({
      lead: 'What did my',
      accent: 'class misunderstand?',
    });
  });

  it('accent a short headline whole, and Chinese by its last word', () => {
    expect(accentParts('Homework games', 'en')).toEqual({ lead: '', accent: 'Homework games' });
    expect(accentParts('Build rubrics fast', 'en')).toEqual({
      lead: 'Build rubrics',
      accent: 'fast',
    });
    const zh = accentParts('几秒钟完成考勤', 'zh');
    expect(zh.lead + zh.accent).toBe('几秒钟完成考勤');
    expect(zh.accent.length).toBeGreaterThan(0);
    expect(zh.lead.length).toBeGreaterThan(0);
  });

  it('alternate dark and light scenes by chapter', () => {
    expect(sceneTheme(0)).toBe('dark');
    expect(sceneTheme(1)).toBe('light');
    expect(sceneTheme(2)).toBe('dark');
  });

  it('show the part of a laptop screen the narration is about, never past its edges', () => {
    // A 1920 × 1200 frame in a 980-wide window that shows 520 of its height.
    const top = panelView('desktop', { x: 100, y: 80, width: 400, height: 100 });
    expect(top.offset).toBe(0);
    expect(top.pop).toEqual({ x: 51, y: 41, width: 204, height: 51 });
    const low = panelView('desktop', { x: 0, y: 1100, width: 400, height: 80 });
    expect(low.offset).toBe(top.height - top.window);
    expect(low.pop?.y).toBeGreaterThan(0);
    expect(panelView('desktop', null).pop).toBeNull();
  });

  it('cut a highlight that runs past the bottom of the captured screen', () => {
    const view = panelView('desktop', { x: 456, y: 557, width: 1404, height: 1306 });
    const scale = 980 / 1920;
    expect(view.pop?.height).toBe(Math.round((1200 - 557) * scale));
  });

  it('skip a highlight that starts below the captured screen', () => {
    const below = panelView('desktop', { x: 494, y: 1608, width: 1329, height: 118 });
    expect(below.pop).toBeNull();
    expect(below.offset).toBe(0);
    expect(panelView('phone', { x: 10, y: 1700, width: 200, height: 200 }).pop).toBeNull();
  });

  it('show a phone screen whole, popping out its highlight', () => {
    const view = panelView('phone', { x: 40, y: 200, width: 700, height: 160 });
    expect(view.offset).toBe(0);
    expect(view.window).toBe(view.height);
    expect(view.pop?.width).toBeGreaterThan(0);
  });

  it('build a screen scene with its headline, its picture and a glowing pop-out', () => {
    const html = screenScene({
      headline: { lead: 'Take attendance', accent: 'in seconds' },
      image: '/__tour/frames/en/attendance.png',
      device: 'desktop',
      focus: { x: 100, y: 80, width: 400, height: 100 },
      theme: 'light',
    });
    expect(html).toContain('data-theme="light"');
    expect(html).toContain('Take');
    expect(html).toContain('class="tm-accent"');
    expect(html).toContain('in seconds');
    expect(html).toContain('url(&quot;/__tour/frames/en/attendance.png&quot;)');
    expect(html).toContain('class="tm-pop"');
  });

  it('leave out the pop-out when a screen has no highlight', () => {
    const html = screenScene({
      headline: { lead: '', accent: 'Seven languages' },
      image: '/__tour/frames/en/languages.png',
      device: 'phone',
      focus: null,
      theme: 'dark',
    });
    expect(html).not.toContain('class="tm-pop"');
    expect(html).toContain('class="tm-panel tm-phone"');
  });

  it('escape every word it is given', () => {
    const html = screenScene({
      headline: { lead: '<b>Bold</b>', accent: '"quotes" & more' },
      image: '/x.png',
      device: 'desktop',
      focus: null,
      theme: 'dark',
    });
    expect(html).not.toContain('<b>Bold</b>');
    expect(html).toContain('&lt;b&gt;Bold&lt;/b&gt;');
    expect(html).toContain('&quot;quotes&quot; &amp; more');
  });

  it('build a title card with floating chips, at most six', () => {
    const html = cardScene({
      kicker: 'Chapter 3',
      title: 'Plan your week',
      text: 'Lesson plans with standards.',
      footer: 'Every student shown is made up.',
      chips: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'],
      theme: 'dark',
    });
    expect(html).toContain('Chapter 3');
    expect(html).toContain('Lesson plans with standards.');
    expect(html.match(/class="tm-chip"/gu)).toHaveLength(6);
    expect(html).not.toContain('Seven');
    expect(html).toContain('Every student shown is made up.');
  });
});
