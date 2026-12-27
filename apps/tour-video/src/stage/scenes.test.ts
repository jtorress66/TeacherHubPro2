import { describe, expect, it } from 'vitest';
import {
  crowdScene,
  dawnScene,
  finaleScene,
  helloScene,
  nightScene,
  ringScene,
  screenScene,
  weekScene,
} from './scenes.ts';

const headline = { lead: 'Take attendance', accent: 'in seconds' };
const count = (html: string, text: string) => html.split(text).length - 1;
const screen = {
  headline,
  image: 'frames/en/attendance.png',
  device: 'desktop' as const,
  focus: { x: 400, y: 300, width: 300, height: 60 },
  seconds: 7,
  side: 1 as const,
};
const thumbs = [
  { image: 'thumbs/en/a.jpg', device: 'desktop' as const },
  { image: 'thumbs/en/b.jpg', device: 'phone' as const },
];

describe('the films’ scenes', () => {
  it('light up what the narrator talks about, with a hand on it when it is small', () => {
    const html = screenScene(screen);
    expect(html).toContain('src="frames/en/attendance.png"');
    expect(count(html, 'class="spot"')).toBe(1);
    expect(count(html, 'class="pointer"')).toBe(1);
    const form = screenScene({ ...screen, focus: { x: 300, y: 50, width: 900, height: 600 } });
    expect(count(form, 'class="spot"')).toBe(1);
    expect(form).not.toContain('class="pointer"');
  });

  it('travel over a screen that has nothing to point at', () => {
    const html = screenScene({ ...screen, focus: null });
    expect(html).toContain('@keyframes way-frames-en-attendance-png-7-00');
    expect(html).not.toContain('class="spot"');
  });

  it('cheer only when asked', () => {
    expect(screenScene(screen)).not.toContain('confetti');
    expect(screenScene({ ...screen, cheer: true })).toContain('class="confetti"');
  });

  it('open at night with the week’s papers drifting in, one after another', () => {
    const html = nightScene({
      clock: '11:47 PM',
      title: 'Sunday night',
      papers: ['One', 'Two', 'Three', 'Four', 'Five', 'Six'],
      seconds: 9,
    });
    expect(html).toContain('11:47 PM');
    expect(count(html, 'class="paper"')).toBe(5);
    expect(html).not.toContain('Six');
  });

  it('break into day with the name', () => {
    expect(dawnScene({ title: headline, name: 'TeacherHubPro' })).toContain('TeacherHubPro');
  });

  it('type one sentence, then deal each day with exactly what is made for it', () => {
    const html = weekScene({
      headline,
      sentence: 'Fractions & quiz',
      days: [
        { name: 'Monday', pieces: [{ name: 'Plan', kind: 1 }] },
        {
          name: 'Friday',
          pieces: [
            { name: 'Slides', kind: 2 },
            { name: 'Quiz', kind: 4 },
          ],
        },
      ],
      seconds: 5,
    });
    expect(count(html, 'class="day"')).toBe(2);
    expect(count(html, '<li ')).toBe(3);
    expect(html).toContain('&amp;');
  });

  it('show a class on many phones, and hello in all seven languages', () => {
    expect(count(crowdScene({ headline, image: 'frames/en/livePlayer.png' }), '<img')).toBe(5);
    expect(count(helloScene(headline), 'class="hello"')).toBe(7);
  });

  it('ask a chapter’s question among the chapter’s own screens', () => {
    const ask = { kicker: 'Chapter 3', question: headline, title: 'Planning', footer: 'Made up.' };
    const html = ringScene({ ...ask, thumbs, seconds: 6 });
    expect(count(html, 'class="ring-card')).toBe(16);
    expect(html).toContain('Chapter 3');
    expect(html).toContain('Made up.');
    expect(ringScene({ ...ask, thumbs: [], seconds: 6 })).not.toContain('ring-card');
  });

  it('end on a wall of screens with the invitation, and say the students are made up', () => {
    const end = {
      title: headline,
      address: 'teacherhubpro.com',
      button: 'Start',
      footer: 'Made up.',
    };
    const html = finaleScene({ ...end, thumbs });
    expect(count(html, 'class="tile"')).toBe(40);
    expect(html).not.toContain('b.jpg');
    expect(html).toContain('teacherhubpro.com');
    expect(html).toContain('Made up.');
    expect(finaleScene({ ...end, thumbs: [] })).not.toContain('class="tile"');
  });
});
