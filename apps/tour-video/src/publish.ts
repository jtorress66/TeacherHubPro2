import { join } from 'node:path';
import { z } from 'zod';
import type { Locale } from '@thp/i18n';
import type { Files, Media } from './make-video.ts';

// Puts a language's finished videos online: each video with WebVTT captions (what browsers play)
// and a poster still, in a folder named for the run, so a new set never hides behind a cached old one.

/** SubRip to WebVTT: a header, and a dot instead of a comma before the milliseconds. */
export const toVtt = (srt: string): string =>
  `WEBVTT\n\n${srt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/gu, '$1.$2')}`;

/** One still from a few seconds in (past the fade-in), sized for the web. */
export const posterArgs = (video: string, out: string): string[] => [
  '-y',
  '-ss',
  '3',
  '-i',
  video,
  '-frames:v',
  '1',
  '-vf',
  'scale=1280:-2',
  '-q:v',
  '3',
  out,
];

/** Puts a local file at a path in online storage. */
export interface Uploader {
  put(remote: string, local: string, contentType: string): Promise<void>;
}

export interface PublishDeps {
  readonly media: Pick<Media, 'run'>;
  readonly files: Files & { read(path: string): Promise<string> };
  readonly uploader: Uploader;
  /** Where the video tool wrote its videos, one folder per language. */
  readonly outDir: string;
  /** This set's folder name (the run number). */
  readonly folder: string;
}

const videoList = z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/u) }));

/** Publishes one language's videos and returns the online folder they are in. */
export async function publishLocale(deps: PublishDeps, locale: Locale): Promise<string> {
  const dir = join(deps.outDir, locale);
  const videos = videoList.parse(JSON.parse(await deps.files.read(join(dir, 'videos.json'))));
  const remote = `${locale}/${deps.folder}`;
  for (const { id } of videos) {
    const local = (ext: string) => join(dir, `${id}.${ext}`);
    await deps.files.write(local('vtt'), toVtt(await deps.files.read(local('srt'))));
    await deps.media.run(posterArgs(local('mp4'), local('jpg')));
    await deps.uploader.put(`${remote}/${id}.mp4`, local('mp4'), 'video/mp4');
    await deps.uploader.put(`${remote}/${id}.vtt`, local('vtt'), 'text/vtt');
    await deps.uploader.put(`${remote}/${id}.jpg`, local('jpg'), 'image/jpeg');
  }
  return remote;
}
