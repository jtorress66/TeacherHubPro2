import { voiceAt } from './film.ts';

// ffmpeg arguments, built as plain strings so they can be tested: small pictures for the rings
// and walls of screens, a film's sound (the voice over the music, which steps back while it
// speaks), its filmed parts, and the finished file.

export const filmFps = 30;

/** Several files as one filter's inputs. */
const inputs = (paths: readonly string[]): string[] => paths.flatMap((path) => ['-i', path]);

/** A small copy of a screen. */
export const thumbArgs = (frame: string, out: string): string[] => [
  '-y',
  '-i',
  frame,
  '-vf',
  'scale=720:-2',
  '-q:v',
  '3',
  out,
];

export interface SoundInput {
  readonly lines: readonly { readonly audio: string; readonly start: number }[];
  readonly music: string;
  readonly seconds: number;
  readonly out: string;
}

export function soundArgs(sound: SoundInput): string[] {
  const placed = sound.lines.map(
    (line, i) =>
      `[${String(i)}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${String(Math.round(voiceAt(line) * 1000))}:all=1[l${String(i)}]`,
  );
  const names = sound.lines.map((_, i) => `[l${String(i)}]`).join('');
  const graph = [
    ...placed,
    `${names}amix=inputs=${String(sound.lines.length)}:normalize=0:duration=longest,apad,atrim=0:${String(sound.seconds)},loudnorm=I=-14.5:TP=-2:LRA=9,aresample=44100,asplit[voice][key]`,
    // The voice alone is evened to YouTube's loudness (-14 LUFS with the music).
    `[${String(sound.lines.length)}:a]volume=0.5[music]`,
    '[music][key]sidechaincompress=threshold=0.02:ratio=5:attack=90:release=650[under]',
    `[voice][under]amix=inputs=2:normalize=0,atrim=0:${String(sound.seconds)},alimiter=limit=0.84:level=0[out]`,
  ];
  return [
    '-y',
    ...inputs([...sound.lines.map((line) => line.audio), sound.music]),
    '-filter_complex',
    graph.join(';'),
    '-map',
    '[out]',
    '-ar',
    '44100',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    sound.out,
  ];
}

/** Encodes pictures arriving one by one into a part of a film. */
export const encodeArgs = (out: string): string[] => [
  '-y',
  '-f',
  'image2pipe',
  '-c:v',
  'mjpeg',
  '-framerate',
  String(filmFps),
  '-i',
  '-',
  '-vf',
  'scale=1920:1080:in_range=full:out_range=tv,format=yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'medium',
  '-crf',
  '21',
  '-maxrate',
  '7M',
  '-bufsize',
  '14M',
  '-g',
  String(filmFps * 2),
  '-r',
  String(filmFps),
  out,
];

/** Joins a film's parts and its sound, ready to play before it has fully loaded. */
export const joinArgs = (list: string, sound: string, out: string): string[] => [
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  list,
  '-i',
  sound,
  '-map',
  '0:v',
  '-map',
  '1:a',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  out,
];

/** ffmpeg's concat list, quoting each path for its parser. */
export const concatList = (clips: readonly string[]): string =>
  clips.map((clip) => `file '${clip.replaceAll("'", "'\\''")}'\n`).join('');

/** Splits a film's pictures into runs of about the same length, one per camera. */
export function shares(frames: number, cameras: number): { from: number; to: number }[] {
  const count = Math.max(1, Math.min(cameras, frames));
  return Array.from({ length: count }, (_, i) => ({
    from: Math.floor((frames * i) / count),
    to: Math.floor((frames * (i + 1)) / count),
  }));
}
