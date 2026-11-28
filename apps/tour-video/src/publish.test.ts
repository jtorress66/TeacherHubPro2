import { describe, expect, it } from 'vitest';
import { posterArgs, publishLocale, toVtt, type PublishDeps } from './publish.ts';

describe('toVtt', () => {
  it('turns SubRip captions into WebVTT, the format browsers play', () => {
    const srt =
      '1\n00:00:00,300 --> 00:00:02,500\nHello, 1,000 teachers.\n\n2\n00:00:02,500 --> 00:01:03,040\nBye.\n';
    expect(toVtt(srt)).toBe(
      'WEBVTT\n\n1\n00:00:00.300 --> 00:00:02.500\nHello, 1,000 teachers.\n\n2\n00:00:02.500 --> 00:01:03.040\nBye.\n',
    );
  });
});

describe('posterArgs', () => {
  it('takes one still from a few seconds in, after the fade, at web size', () => {
    expect(posterArgs('v/en/overview.mp4', 'v/en/overview.jpg')).toEqual([
      '-y',
      '-ss',
      '3',
      '-i',
      'v/en/overview.mp4',
      '-frames:v',
      '1',
      '-vf',
      'scale=1280:-2',
      '-q:v',
      '3',
      'v/en/overview.jpg',
    ]);
  });
});

function fakes(files: Record<string, string>) {
  const written: Record<string, string> = {};
  const ran: string[][] = [];
  const uploaded: { remote: string; local: string; type: string }[] = [];
  const deps: PublishDeps = {
    media: {
      run: (args) => {
        ran.push([...args]);
        return Promise.resolve();
      },
    },
    files: {
      read: (path) => {
        const text = files[path.replaceAll('\\', '/')];
        return text === undefined ? Promise.reject(new Error(`no ${path}`)) : Promise.resolve(text);
      },
      write: (path, text) => {
        written[path.replaceAll('\\', '/')] = text;
        return Promise.resolve();
      },
    },
    uploader: {
      put: (remote, local, type) => {
        uploaded.push({ remote, local: local.replaceAll('\\', '/'), type });
        return Promise.resolve();
      },
    },
    outDir: 'out',
    folder: '123',
  };
  return { deps, written, ran, uploaded };
}

describe('publishLocale', () => {
  it('uploads each video with its captions and poster into a folder of its own run', async () => {
    const { deps, written, ran, uploaded } = fakes({
      'out/es/videos.json': JSON.stringify([
        { id: 'overview', title: 'x' },
        { id: 'chapter-live' },
      ]),
      'out/es/overview.srt': '1\n00:00:00,300 --> 00:00:01,000\nHola.\n',
      'out/es/chapter-live.srt': '1\n00:00:00,300 --> 00:00:01,000\nEn vivo.\n',
    });

    const folder = await publishLocale(deps, 'es');

    expect(written['out/es/overview.vtt']).toBe(
      'WEBVTT\n\n1\n00:00:00.300 --> 00:00:01.000\nHola.\n',
    );
    expect(ran.map((args) => args.at(-1)?.replaceAll('\\', '/'))).toEqual([
      'out/es/overview.jpg',
      'out/es/chapter-live.jpg',
    ]);
    expect(uploaded).toEqual([
      { remote: 'es/123/overview.mp4', local: 'out/es/overview.mp4', type: 'video/mp4' },
      { remote: 'es/123/overview.vtt', local: 'out/es/overview.vtt', type: 'text/vtt' },
      { remote: 'es/123/overview.jpg', local: 'out/es/overview.jpg', type: 'image/jpeg' },
      { remote: 'es/123/chapter-live.mp4', local: 'out/es/chapter-live.mp4', type: 'video/mp4' },
      { remote: 'es/123/chapter-live.vtt', local: 'out/es/chapter-live.vtt', type: 'text/vtt' },
      { remote: 'es/123/chapter-live.jpg', local: 'out/es/chapter-live.jpg', type: 'image/jpeg' },
    ]);
    expect(folder).toBe('es/123');
  });

  it('refuses a video list that is not the video tool’s', async () => {
    const { deps } = fakes({ 'out/en/videos.json': '{"nope":true}' });
    await expect(publishLocale(deps, 'en')).rejects.toThrow();
  });
});
