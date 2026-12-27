import { describe, expect, it } from 'vitest';
import {
  chapterAt,
  clock,
  keyAction,
  nextSpeed,
  playedPercent,
  seekTo,
} from './video-player-logic.ts';

describe('the video player', () => {
  it('shows times as minutes and seconds, and hours only when needed', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(2.9)).toBe('0:02');
    expect(clock(119)).toBe('1:59');
    expect(clock(3723)).toBe('1:02:03');
  });

  it('shows 0:00 before the video knows its length', () => {
    expect(clock(Number.NaN)).toBe('0:00');
    expect(clock(Number.POSITIVE_INFINITY)).toBe('0:00');
    expect(clock(-4)).toBe('0:00');
  });

  it('knows which chapter is playing', () => {
    const chapters = [
      { title: 'The story', start: 0, number: null },
      { title: 'Getting started', start: 90.5, number: 1 },
      { title: 'Classes', start: 150, number: 2 },
    ];
    expect(chapterAt(chapters, 0)?.title).toBe('The story');
    expect(chapterAt(chapters, 90.4)?.title).toBe('The story');
    // A jump to a chapter lands on it, even when the video rounds the moment down a little.
    expect(chapterAt(chapters, 90.45)?.title).toBe('Getting started');
    expect(chapterAt(chapters, 999)?.title).toBe('Classes');
    expect(chapterAt([], 5)).toBeNull();
  });

  it('steps through the speeds and comes back to normal', () => {
    expect(nextSpeed(1)).toBe(1.25);
    expect(nextSpeed(1.25)).toBe(1.5);
    expect(nextSpeed(1.5)).toBe(0.75);
    expect(nextSpeed(0.75)).toBe(1);
    expect(nextSpeed(3)).toBe(1);
  });

  it('keeps a jump inside the video', () => {
    expect(seekTo(10, 5, 100)).toBe(15);
    expect(seekTo(3, -5, 100)).toBe(0);
    expect(seekTo(98, 5, 100)).toBe(100);
    expect(seekTo(3, 5, Number.NaN)).toBe(8);
  });

  it('shows how much has played', () => {
    expect(playedPercent(30, 120)).toBe(25);
    expect(playedPercent(5, Number.NaN)).toBe(0);
    expect(playedPercent(200, 120)).toBe(100);
  });

  it('maps the usual video keys, and leaves every other key alone', () => {
    expect(keyAction(' ')).toBe('toggle');
    expect(keyAction('k')).toBe('toggle');
    expect(keyAction('ArrowLeft')).toBe('back');
    expect(keyAction('ArrowRight')).toBe('forward');
    expect(keyAction('M')).toBe('mute');
    expect(keyAction('c')).toBe('captions');
    expect(keyAction('f')).toBe('fullscreen');
    expect(keyAction('Tab')).toBeNull();
    expect(keyAction('Enter')).toBeNull();
  });
});
