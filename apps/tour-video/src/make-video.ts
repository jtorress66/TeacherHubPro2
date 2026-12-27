import { join, resolve } from 'node:path';
import { err, ok, type Language, type Result } from '@thp/domain';
import type { TextToSpeechError } from '@thp/ports';
import { layOut } from './film.ts';
import { compose, toWav } from './music.ts';
import type { SpeechMood } from './narrator.ts';
import { concatList, joinArgs, soundArgs } from './render.ts';
import type { VideoPlan } from './script.ts';
import { filmPage, type HueMoment, type SkyMoment } from './stage/film-page.ts';
import { captionsFor, speakingSeconds, toSrt } from './timeline.ts';

/** Speaks a line and returns the audio file's path. */
export interface Voice {
  speak(
    text: string,
    language: Language,
    mood?: SpeechMood,
  ): Promise<Result<string, TextToSpeechError>>;
}

/** The ffmpeg work, behind a seam so the plan can be tested without making videos. */
export interface Media {
  /** How long an audio file plays. */
  seconds(audio: string): Promise<number>;
  /** Runs ffmpeg with these arguments. */
  run(args: readonly string[]): Promise<void>;
}

export interface Files {
  write(path: string, content: string | Uint8Array): Promise<void>;
}

/** Films a page whose `window.seek(t)` draws any moment, and returns the parts in order. */
export interface Camera {
  film(
    /** The page for one part of the film, between two moments in seconds. */
    page: (from: number, to: number) => string,
    seconds: number,
    folder: string,
  ): Promise<readonly string[]>;
}

export interface VideoDeps {
  readonly voice: Voice;
  readonly media: Media;
  readonly files: Files;
  readonly camera: Camera;
  readonly outDir: string;
  /**
   * With a silent stand-in voice, hold each scene as long as the line would take to say, so a
   * free preview has the real films' rhythm.
   */
  readonly paced: boolean;
}

export interface MadeVideo {
  readonly id: string;
  readonly title: string;
  readonly file: string;
  readonly captions: string;
  readonly seconds: number;
  /** The moment that makes the best still picture: the film's question, once it is all there. */
  readonly poster: number;
  /** Where each chapter opens, for a film of several; empty for a short one. */
  readonly chapters: readonly { readonly title: string; readonly start: number }[];
}

export interface VideoProblem {
  readonly code: 'voice_failed';
  /** Which scene's line the voice service could not speak, counting from 0. */
  readonly scene: number;
  readonly reason: TextToSpeechError['code'];
}

/** By then a question's words have all arrived. */
const posterAfter = 2.7;

/** How long the sky takes to change around a scene's start. */
const skyBefore = 0.6;
const skyAfter = 1.7;

/** A value's moments: it changes only around a scene that asks for another. */
function momentsOf<T>(
  scenes: readonly { readonly start: number; readonly value: T }[],
  otherwise: T,
  seconds: number,
): { readonly at: number; readonly value: T }[] {
  let value = scenes[0]?.value ?? otherwise;
  const moments = [{ at: 0, value }];
  for (const scene of scenes) {
    if (scene.value === value) continue;
    moments.push({ at: scene.start - skyBefore, value });
    value = scene.value;
    moments.push({ at: scene.start + skyAfter, value });
  }
  return [...moments, { at: seconds, value }];
}

export const skiesOf = (
  scenes: readonly { readonly sky: SkyMoment['sky']; readonly start: number }[],
  seconds: number,
): SkyMoment[] =>
  momentsOf(
    scenes.map(({ sky, start }) => ({ start, value: sky })),
    'day',
    seconds,
  ).map(({ at, value }) => ({ at, sky: value }));

export const huesOf = (
  scenes: readonly { readonly hue: number; readonly start: number }[],
  seconds: number,
): HueMoment[] =>
  momentsOf(
    scenes.map(({ hue, start }) => ({ start, value: hue })),
    0,
    seconds,
  ).map(({ at, value }) => ({ at, hue: value }));

interface Placed {
  readonly sky: SkyMoment['sky'];
  readonly start: number;
  readonly opens?: string;
}

/**
 * The film's music: one piece, or one for each chapter of a long film, so the music rings out and
 * starts afresh where a chapter opens.
 */
function scoreOf(scenes: readonly Placed[], seconds: number): Uint8Array {
  const openings = scenes.flatMap(({ opens, start }) => (opens === undefined ? [] : [start]));
  const starts = openings.length === 0 ? [0] : openings;
  return toWav(
    starts.map((from, i) => {
      const to = starts[i + 1] ?? seconds;
      const within = scenes.filter(({ start }) => start >= from && start < to);
      return compose({
        seconds: to - from,
        dayAt: (within.find((scene) => scene.sky !== 'night')?.start ?? from) - from,
        cuts: within.slice(1).map((scene) => scene.start - from),
      });
    }),
  );
}

/**
 * Says every line of a film, so its voice is saved before anything else is made; null for a scene
 * without words.
 */
export async function speakLines(
  deps: Pick<VideoDeps, 'voice'>,
  plan: VideoPlan,
  language: Language,
): Promise<Result<readonly (string | null)[], VideoProblem>> {
  const lines: (string | null)[] = [];
  for (const [scene, { narration, mood }] of plan.scenes.entries()) {
    if (narration === '') {
      lines.push(null);
      continue;
    }
    const audio = await deps.voice.speak(narration, language, mood);
    if (!audio.ok) return err({ code: 'voice_failed', scene, reason: audio.error.code });
    lines.push(audio.value);
  }
  return ok(lines);
}

/** Narrates, scores, films and joins one video, and writes its captions. */
export async function makeVideo(
  deps: VideoDeps,
  plan: VideoPlan,
  language: Language,
): Promise<Result<MadeVideo, VideoProblem>> {
  const spoken = await speakLines(deps, plan, language);
  if (!spoken.ok) return spoken;
  const heard = await Promise.all(
    spoken.value.map(async (audio, i) => {
      if (audio === null) return 0;
      const seconds = await deps.media.seconds(audio);
      const words = plan.scenes[i]?.narration ?? '';
      return deps.paced ? Math.max(seconds, speakingSeconds(words, language)) : seconds;
    }),
  );
  const scenes = layOut(
    plan.scenes.map((scene, i) => ({
      ...scene,
      speech: heard[i] ?? 0,
      audio: spoken.value[i] ?? null,
    })),
  );
  const seconds = Number(scenes.reduce((sum, scene) => sum + scene.seconds, 0).toFixed(2));
  // Absolute, because ffmpeg's list reads its paths from the list's own folder.
  const work = resolve(deps.outDir, 'work', language, plan.id);

  const music = join(work, 'music.wav');
  await deps.files.write(music, scoreOf(scenes, seconds));
  const sound = join(work, 'sound.m4a');
  const lines = scenes.flatMap(({ audio, start }) => (audio === null ? [] : [{ audio, start }]));
  await deps.media.run(soundArgs({ lines, music, seconds, out: sound }));

  const film = {
    scenes: scenes.map(({ start, seconds: length, draw }) => ({
      start,
      seconds: length,
      html: draw(length),
    })),
    seconds,
    skies: skiesOf(scenes, seconds),
    hues: huesOf(scenes, seconds),
  };
  const parts = await deps.camera.film((from, to) => filmPage(film, { from, to }), seconds, work);
  const list = join(work, 'parts.txt');
  await deps.files.write(list, concatList(parts));
  const file = join(deps.outDir, language, `${plan.id}.mp4`);
  await deps.media.run(joinArgs(list, sound, file));
  const captions = join(deps.outDir, language, `${plan.id}.srt`);
  await deps.files.write(captions, toSrt(captionsFor(scenes)));
  const still = scenes.find((scene) => scene.still) ?? scenes.find((s) => s.sky !== 'night');
  return ok({
    id: plan.id,
    title: plan.title,
    file,
    captions,
    seconds: Number(seconds.toFixed(1)),
    poster: Number(((still?.start ?? 0) + posterAfter).toFixed(1)),
    chapters: scenes.flatMap(({ opens, start }) =>
      opens === undefined ? [] : [{ title: opens, start: Number(start.toFixed(1)) }],
    ),
  });
}
