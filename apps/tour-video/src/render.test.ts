import { describe, expect, it } from 'vitest';
import { concatList, encodeArgs, joinArgs, shares, soundArgs, thumbArgs } from './render.ts';

const filterOf = (args: readonly string[]) => args[args.indexOf('-filter_complex') + 1] ?? '';

describe('soundArgs', () => {
  const args = soundArgs({
    lines: [
      { audio: 'a.mp3', start: 0 },
      { audio: 'b.mp3', start: 7.1 },
    ],
    music: 'music.wav',
    seconds: 12,
    out: 'sound.m4a',
  });

  it('starts each line just after its scene arrives', () => {
    expect(filterOf(args)).toContain('adelay=550:all=1[l0]');
    expect(filterOf(args)).toContain('adelay=7650:all=1[l1]');
  });

  it('evens the voice alone, so the music never swells in its pauses, and lowers the music under it', () => {
    expect(filterOf(args)).toContain('[2:a]volume=');
    expect(filterOf(args)).toContain('sidechaincompress');
    const graph = filterOf(args);
    expect(graph).toMatch(/loudnorm=I=-14[^;]*asplit\[voice\]/u);
    expect(graph.split(';').at(-1)).not.toContain('loudnorm');
    expect(graph).toContain('alimiter');
    expect(args.at(-1)).toBe('sound.m4a');
  });
});

describe('the film’s files', () => {
  it('encodes pictures as they come, thirty a second, for every player', () => {
    const args = encodeArgs('part.mp4');
    expect(args).toEqual(expect.arrayContaining(['image2pipe', '-framerate', '30', 'libx264']));
    expect(args.join(' ')).toContain('format=yuv420p');
  });

  it('joins parts and sound without encoding again, ready to stream', () => {
    const args = joinArgs('parts.txt', 'sound.m4a', 'film.mp4');
    expect(args).toEqual(expect.arrayContaining(['-c', 'copy', '-movflags', '+faststart']));
  });

  it('makes a small copy of a screen', () => {
    expect(thumbArgs('frames/en/a.png', 'thumbs/en/a.jpg')).toContain('scale=720:-2');
  });

  it('lists clips for joining, quoting paths safely', () => {
    expect(concatList(['clips/1.mp4', "clips/it's.mp4"])).toBe(
      "file 'clips/1.mp4'\nfile 'clips/it'\\''s.mp4'\n",
    );
  });
});

describe('shares', () => {
  it('splits a film between cameras with no picture lost or drawn twice', () => {
    expect(shares(10, 3)).toEqual([
      { from: 0, to: 3 },
      { from: 3, to: 6 },
      { from: 6, to: 10 },
    ]);
    expect(shares(2, 5)).toHaveLength(2);
  });
});
