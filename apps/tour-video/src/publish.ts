import { join } from 'node:path';
import { z } from 'zod';
import type { Locale } from '@thp/i18n';
import type { Files, Media } from './make-video.ts';

// Puts a language's finished videos online: each video with WebVTT captions (what browsers play)
// and a poster still, in a folder named for the run, so a new set never hides behind a cached old one.

/** SubRip to WebVTT: a header, and a dot instead of a comma before the milliseconds. */
export const toVtt = (srt: string): string =>
  `WEBVTT\n\n${srt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/gu, '$1.$2')}`;

/** One still from the film, at the moment it chose for its poster, sized for the web. */
export const posterArgs = (video: string, seconds: number, out: string): string[] => [
  '-y',
  '-ss',
  String(seconds),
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
  readonly files: Files & {
    read(path: string): Promise<string>;
    /** The names of the files in a folder. */
    list(folder: string): Promise<readonly string[]>;
  };
  readonly uploader: Uploader;
  /** Where the video tool wrote its videos, one folder per language. */
  readonly outDir: string;
  /** This set's folder name (the run number). */
  readonly folder: string;
}

const videoList = z.array(
  z.object({ id: z.string().regex(/^[a-z0-9-]+$/u), poster: z.number().min(0).default(3) }),
);

/** A language's films may come from several machines, each with its own list. */
export const isVideoList = (name: string): boolean => /^videos(-[a-z0-9-]+)?\.json$/u.test(name);

/** Publishes one language's videos and returns the online folder they are in. */
export async function publishLocale(deps: PublishDeps, locale: Locale): Promise<string> {
  const dir = join(deps.outDir, locale);
  const lists = (await deps.files.list(dir)).filter(isVideoList).sort();
  const videos = (
    await Promise.all(
      lists.map(async (name) =>
        videoList.parse(JSON.parse(await deps.files.read(join(dir, name)))),
      ),
    )
  ).flat();
  const remote = `${locale}/${deps.folder}`;
  for (const { id, poster } of videos) {
    const local = (ext: string) => join(dir, `${id}.${ext}`);
    await deps.files.write(local('vtt'), toVtt(await deps.files.read(local('srt'))));
    await deps.media.run(posterArgs(local('mp4'), poster, local('jpg')));
    await deps.uploader.put(`${remote}/${id}.mp4`, local('mp4'), 'video/mp4');
    await deps.uploader.put(`${remote}/${id}.vtt`, local('vtt'), 'text/vtt');
    await deps.uploader.put(`${remote}/${id}.jpg`, local('jpg'), 'image/jpeg');
  }
  return remote;
}
