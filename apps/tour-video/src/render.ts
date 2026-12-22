import { leadSeconds } from './timeline.ts';

// ffmpeg arguments for one scene: its recorded opening motion (the capture draws each scene's
// first second and a half frame by frame: apps/web/src/server/tour-motion.ts), then its last
// frame held with a gentle drift while the narration plays, faded in and out. Built as plain
// strings so they can be tested.

const fps = 30;
/** The recorded motion's length; tour-motion.ts records the same. */
const motionSeconds = 1.5;
/** A scene shorter than its motion still holds its last frame a moment. */
const shortestHold = 0.1;
const fadeSeconds = 0.4;
const drift = 0.035;

export interface SceneInput {
  /** The folder with the motion's frames (0000.jpg, 0001.jpg…) and its last frame (hold.png). */
  readonly motion: string;
  readonly audio: string;
  readonly seconds: number;
  readonly out: string;
}

const short = (value: number): string => value.toFixed(1).replace(/\.0$/u, '');

export function sceneArgs(scene: SceneInput): string[] {
  const hold = Math.max(shortestHold, Number((scene.seconds - motionSeconds).toFixed(2)));
  const holdFrames = Math.max(1, Math.round(hold * fps));
  const still = [
    // Upscaling first keeps zoompan's steps smooth instead of jittery.
    'scale=3840:2160',
    [
      `zoompan=z='1+${String(drift)}*on/${String(holdFrames)}'`,
      "x='iw/2-iw/zoom/2'",
      "y='ih/2-ih/zoom/2'",
      'd=1',
      's=1920x1080',
      `fps=${String(fps)}`,
    ].join(':'),
    'setsar=1',
  ].join(',');
  const video = [
    `[0:v]fps=${String(fps)},scale=1920:1080,setsar=1[m]`,
    `[1:v]${still}[h]`,
    [
      '[m][h]concat=n=2:v=1:a=0',
      `fade=t=in:st=0:d=${String(fadeSeconds)}`,
      `fade=t=out:st=${short(scene.seconds - fadeSeconds)}:d=${String(fadeSeconds)}`,
      'format=yuv420p[v]',
    ].join(','),
  ].join(';');
  const audio = [
    `adelay=${String(leadSeconds * 1000)}:all=1`,
    'apad',
    `atrim=0:${String(scene.seconds)}`,
  ].join(',');
  return [
    '-y',
    '-framerate',
    String(fps),
    '-i',
    `${scene.motion}/%04d.jpg`,
    '-loop',
    '1',
    '-framerate',
    String(fps),
    '-t',
    String(hold),
    '-i',
    `${scene.motion}/hold.png`,
    '-i',
    scene.audio,
    '-filter_complex',
    `${video};[2:a]${audio}[a]`,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-t',
    String(scene.seconds),
    '-r',
    String(fps),
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '44100',
    '-ac',
    '2',
    scene.out,
  ];
}

/** ffmpeg's concat list, quoting each path for its parser. */
export const concatList = (clips: readonly string[]): string =>
  clips.map((clip) => `file '${clip.replaceAll("'", "'\\''")}'\n`).join('');
