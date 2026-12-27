import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { err, ok } from '@thp/domain';
import {
  huesOf,
  makeVideo,
  skiesOf,
  speakLines,
  type Camera,
  type Files,
  type Media,
  type Voice,
} from './make-video.ts';
import type { SpeechMood } from './narrator.ts';
import type { VideoPlan } from './script.ts';

const plan: VideoPlan = {
  id: 'chapter-live',
  title: 'TeacherHubPro: Live classroom games',
  description: 'Play together.',
  scenes: [
    { narration: 'Live games.', mood: 'quiet', sky: 'night', hue: 0, draw: () => '<p>card</p>' },
    {
      narration: 'Start a live game. Students join with a PIN.',
      sky: 'day',
      hue: 26,
      draw: (seconds) => `<p>lobby for ${String(seconds)}</p>`,
    },
  ],
};

class FakeMedia implements Media {
  readonly runs: (readonly string[])[] = [];
  constructor(private readonly audioSeconds = 3) {}
  seconds() {
    return Promise.resolve(this.audioSeconds);
  }
  run(args: readonly string[]) {
    this.runs.push(args);
    return Promise.resolve();
  }
}

class MemoryFiles implements Files {
  readonly written = new Map<string, string | Uint8Array>();
  write(path: string, content: string | Uint8Array) {
    this.written.set(path, content);
    return Promise.resolve();
  }
}

class FakeCamera implements Camera {
  readonly filmed: { readonly page: string; readonly seconds: number }[] = [];
  film(page: (from: number, to: number) => string, seconds: number, folder: string) {
    this.filmed.push({ page: page(0, seconds), seconds });
    return Promise.resolve([`${folder}/part-00.mp4`]);
  }
}

class FakeVoice implements Voice {
  readonly said: { readonly text: string; readonly mood: SpeechMood | undefined }[] = [];
  speak(text: string, _language: string, mood?: SpeechMood) {
    this.said.push({ text, mood });
    return Promise.resolve(ok(`voice/${String(text.length)}.mp3`));
  }
}

const deps = (media = new FakeMedia(), paced = false) => ({
  voice: new FakeVoice(),
  media,
  files: new MemoryFiles(),
  camera: new FakeCamera(),
  outDir: 'out',
  paced,
});

describe('makeVideo', () => {
  it('films the whole story in one go, each scene as long as its line needs', async () => {
    const d = deps();
    const result = await makeVideo(d, plan, 'en');

    // Each scene: 0.55 s to arrive, 3 s of voice, 0.5 s to take it in.
    expect(d.camera.filmed).toHaveLength(1);
    expect(d.camera.filmed[0]?.seconds).toBeCloseTo(8.1);
    expect(d.camera.filmed[0]?.page).toContain('lobby for 4.05');
    expect(result).toEqual({
      ok: true,
      value: {
        id: 'chapter-live',
        title: plan.title,
        file: join('out', 'en', 'chapter-live.mp4'),
        captions: join('out', 'en', 'chapter-live.srt'),
        seconds: 8.1,
        // Just after daylight comes, when the words are all there.
        poster: 6.8,
        chapters: [],
      },
    });
  });

  it('puts the voice over its own music, then joins picture and sound', async () => {
    const d = deps();
    await makeVideo(d, plan, 'en');
    const work = resolve('out', 'work', 'en', 'chapter-live');
    expect(d.files.written.get(join(work, 'music.wav'))).toBeInstanceOf(Uint8Array);
    expect(d.media.runs).toHaveLength(2);
    expect(d.media.runs[0]).toEqual(
      expect.arrayContaining(['voice/11.mp3', 'voice/44.mp3', join(work, 'music.wav')]),
    );
    expect(d.media.runs[1]?.at(-1)).toBe(join('out', 'en', 'chapter-live.mp4'));
  });

  it('says each line in its mood', async () => {
    const d = deps();
    await makeVideo(d, plan, 'en');
    expect(d.voice.said.map((line) => line.mood)).toEqual(['quiet', undefined]);
  });

  it('writes captions that follow each scene’s start', async () => {
    const d = deps();
    await makeVideo(d, plan, 'en');
    const srt = d.files.written.get(join('out', 'en', 'chapter-live.srt'));
    expect(srt).toContain('00:00:00,550 --> 00:00:03,550\nLive games.');
    expect(srt).toContain('00:00:04,600 --> ');
    expect(srt).toContain('Students join with a PIN.');
  });

  it('holds scenes as long as their words take to say when the voice is a silent stand-in', async () => {
    const result = await makeVideo(deps(new FakeMedia(0.25), true), plan, 'en');
    // "Live games." holds the shortest scene; the second line (9 words) takes 3.6 s.
    expect(result.ok && result.value.seconds).toBeCloseTo(3.4 + 0.55 + 3.6 + 0.5, 1);
  });

  it('says nothing over a scene without words, and gives it its time', async () => {
    const d = deps();
    const quiet = { narration: '', sky: 'day' as const, hue: 0, draw: () => '<p>logo</p>' };
    const result = await makeVideo(d, { ...plan, scenes: [...plan.scenes, quiet] }, 'en');
    expect(d.voice.said).toHaveLength(2);
    expect(result.ok && result.value.seconds).toBeCloseTo(8.1 + 3.4);
  });

  it('marks where each chapter opens, takes its still where asked, and lets the music breathe', async () => {
    const d = deps();
    const [night, lobby] = plan.scenes;
    if (night === undefined || lobby === undefined) throw new Error('no scenes');
    const scenes = [
      { ...night, opens: 'The story' },
      { ...lobby, still: true },
      { ...lobby, opens: 'Live games' },
    ];
    const result = await makeVideo(d, { ...plan, id: 'full', scenes }, 'en');
    expect(result.ok && result.value.chapters).toEqual([
      { title: 'The story', start: 0 },
      { title: 'Live games', start: 8.1 },
    ]);
    expect(result.ok && result.value.poster).toBe(6.8);
    const music = d.files.written.get(join(resolve('out', 'work', 'en', 'full'), 'music.wav'));
    // Two pieces of music, one after the other, exactly as long as the film.
    expect(music).toHaveLength(44 + Math.round(12.15 * 44_100) * 4);
  });

  it('stops with the scene whose narration failed, before filming anything', async () => {
    const failing: Voice = { speak: () => Promise.resolve(err({ code: 'rate_limited' })) };
    const d = { ...deps(), voice: failing };
    const problem = {
      ok: false,
      error: { code: 'voice_failed', scene: 0, reason: 'rate_limited' },
    };
    expect(await makeVideo(d, plan, 'en')).toEqual(problem);
    expect(await speakLines(d, plan, 'en')).toEqual(problem);
    expect(d.camera.filmed).toHaveLength(0);
  });
});

describe('huesOf', () => {
  it('turns the light around the scene that brings another colour', () => {
    const scenes = [
      { hue: 0, start: 0 },
      { hue: 26, start: 9 },
    ];
    expect(huesOf(scenes, 20)).toEqual([
      { at: 0, hue: 0 },
      { at: 8.4, hue: 0 },
      { at: 10.7, hue: 26 },
      { at: 20, hue: 26 },
    ]);
  });
});

describe('skiesOf', () => {
  it('changes the sky around the scene that asks for another', () => {
    expect(
      skiesOf(
        [
          { sky: 'night', start: 0 },
          { sky: 'dawn', start: 9 },
          { sky: 'dawn', start: 14 },
        ],
        20,
      ),
    ).toEqual([
      { at: 0, sky: 'night' },
      { at: 8.4, sky: 'night' },
      { at: 10.7, sky: 'dawn' },
      { at: 20, sky: 'dawn' },
    ]);
  });

  it('stays in daylight when nothing asks for more', () => {
    expect(skiesOf([], 5)).toEqual([
      { at: 0, sky: 'day' },
      { at: 5, sky: 'day' },
    ]);
  });
});
