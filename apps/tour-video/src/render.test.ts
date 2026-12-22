import { describe, expect, it } from 'vitest';
import { concatList, sceneArgs } from './render.ts';

const scene = {
  motion: 'motion/en/liveLobby',
  audio: 'voice/abc.mp3',
  seconds: 5,
  out: 'clips/1.mp4',
};

const filterOf = (args: readonly string[]) => args[args.indexOf('-filter_complex') + 1] ?? '';

describe('sceneArgs', () => {
  it('plays the scene’s recorded motion, then holds its last frame for the rest of the line', () => {
    const args = sceneArgs(scene);
    expect(args).toEqual(
      expect.arrayContaining([
        '-framerate',
        '30',
        '-i',
        'motion/en/liveLobby/%04d.jpg',
        '-loop',
        '1',
        '-t',
        '3.5',
        '-i',
        'motion/en/liveLobby/hold.png',
        '-i',
        scene.audio,
        '-t',
        '5',
        scene.out,
      ]),
    );
    expect(args).toEqual(expect.arrayContaining(['-c:v', 'libx264', '-pix_fmt', 'yuv420p']));
    const filter = filterOf(args);
    expect(filter).toContain('concat=n=2:v=1:a=0');
    expect(filter).toContain('fade=t=out:st=4.6');
    expect(filter).toContain('adelay=300');
  });

  it('drifts gently toward the middle while the last frame holds', () => {
    const filter = filterOf(sceneArgs(scene));
    // 3.5 seconds of hold at 30 frames a second.
    expect(filter).toContain("zoompan=z='1+0.035*on/105'");
    expect(filter).toContain('s=1920x1080');
  });

  it('holds at least a moment when the line is shorter than the motion', () => {
    expect(sceneArgs({ ...scene, seconds: 1.5 })).toEqual(
      expect.arrayContaining(['-t', '0.1', '-i', 'motion/en/liveLobby/hold.png']),
    );
  });
});

describe('concatList', () => {
  it('lists clips for joining, quoting paths safely', () => {
    expect(concatList(['clips/1.mp4', "clips/it's.mp4"])).toBe(
      "file 'clips/1.mp4'\nfile 'clips/it'\\''s.mp4'\n",
    );
  });
});
