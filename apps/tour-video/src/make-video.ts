import { join, resolve } from 'node:path';
import { err, ok, type Language, type Result } from '@thp/domain';
import type { TextToSpeechError } from '@thp/ports';
import { layOut } from './film.ts';
import { compose, toWav } from './music.ts';
import type { SpeechMood } from './narrator.ts';
import { concatList, joinArgs, soundArgs } from './render.ts';
import type { VideoPlan } from './script.ts';
import { filmPage, type SkyMoment } from './stage/film-page.ts';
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
  film(page: string, seconds: number, folder: string): Promise<readonly string[]>;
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

/** The sky's moments: it changes only where a scene asks for another. */
export function skiesOf(
  scenes: readonly { readonly sky: SkyMoment['sky']; readonly start: number }[],
  seconds: number,
): SkyMoment[] {
  let sky = scenes[0]?.sky ?? 'day';
  const moments: SkyMoment[] = [{ at: 0, sky }];
  for (const scene of scenes) {
    if (scene.sky === sky) continue;
    moments.push({ at: scene.start - skyBefore, sky });
    sky = scene.sky;
    moments.push({ at: scene.start + skyAfter, sky });
  }
  return [...moments, { at: seconds, sky }];
}

/** Says every line of a film, so its voice is saved before anything else is made. */
export async function speakLines(
  deps: Pick<VideoDeps, 'voice'>,
  plan: VideoPlan,
  language: Language,
): Promise<Result<readonly string[], VideoProblem>> {
  const lines: string[] = [];
  for (const [scene, { narration, mood }] of plan.scenes.entries()) {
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
      const seconds = await deps.media.seconds(audio);
      const words = plan.scenes[i]?.narration ?? '';
      return deps.paced ? Math.max(seconds, speakingSeconds(words, language)) : seconds;
    }),
  );
  const scenes = layOut(
    plan.scenes.map((scene, i) => ({
      ...scene,
      speech: heard[i] ?? 0,
      audio: spoken.value[i] ?? '',
    })),
  );
  const seconds = Number(scenes.reduce((sum, scene) => sum + scene.seconds, 0).toFixed(2));
  // Absolute, because ffmpeg's list reads its paths from the list's own folder.
  const work = resolve(deps.outDir, 'work', language, plan.id);

  const music = join(work, 'music.wav');
  const score = compose({
    seconds,
    dayAt: scenes.find((scene) => scene.sky !== 'night')?.start ?? 0,
    cuts: scenes.slice(1).map((scene) => scene.start),
  });
  await deps.files.write(music, toWav(score));
  const sound = join(work, 'sound.m4a');
  await deps.media.run(soundArgs({ lines: scenes, music, seconds, out: sound }));

  const page = filmPage({
    scenes: scenes.map(({ start, seconds: length, draw }) => ({
      start,
      seconds: length,
      html: draw(length),
    })),
    seconds,
    skies: skiesOf(scenes, seconds),
    hue: plan.hue,
  });
  const parts = await deps.camera.film(page, seconds, work);
  const list = join(work, 'parts.txt');
  await deps.files.write(list, concatList(parts));
  const file = join(deps.outDir, language, `${plan.id}.mp4`);
  await deps.media.run(joinArgs(list, sound, file));
  const captions = join(deps.outDir, language, `${plan.id}.srt`);
  await deps.files.write(captions, toSrt(captionsFor(scenes)));
  const opening = scenes.find((scene) => scene.sky !== 'night')?.start ?? 0;
  return ok({
    id: plan.id,
    title: plan.title,
    file,
    captions,
    seconds: Number(seconds.toFixed(1)),
    poster: Number((opening + posterAfter).toFixed(1)),
  });
}
