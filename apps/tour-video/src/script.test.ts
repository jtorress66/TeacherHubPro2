import { describe, expect, it } from 'vitest';
import { createTranslator } from '@thp/i18n';
import type { Manifest } from './manifest.ts';
import { planVideos } from './script.ts';

const first = {
  id: 'liveLobby',
  chapter: 'live',
  device: 'desktop' as const,
  focus: { x: 10, y: 20, width: 300, height: 90 },
};

const manifest: Manifest = {
  locale: 'en',
  chapters: [
    { id: 'live', hero: 'liveReveal' },
    { id: 'families', hero: 'parentPortal' },
  ],
  steps: [
    first,
    { id: 'liveReveal', chapter: 'live', device: 'desktop', focus: null },
    { id: 'parentPortal', chapter: 'families', device: 'phone', focus: null },
  ],
};

const en = createTranslator('en');

describe('planVideos', () => {
  const videos = planVideos(manifest, 'en', 7);

  it('makes a short overview, one video per chapter, then the full tour', () => {
    expect(videos.map((v) => v.id)).toEqual([
      'overview',
      'chapter-live',
      'chapter-families',
      'full',
    ]);
    expect(videos[0]?.title).toBe(en('demo.video.introTitle'));
    expect(videos[1]?.title).toBe(`TeacherHubPro: ${en('demo.chapters.live.title')}`);
  });

  it('describes each video for its upload, ending with the tour’s address', () => {
    expect(videos[0]?.description).toBe(
      `${en('demo.metaDescription')}

${en('demo.video.madeUp')}
https://teacherhubpro.com/en/demo`,
    );
    expect(videos[1]?.description.startsWith(en('demo.chapters.live.intro'))).toBe(true);
  });

  it('tells the overview as a story, from Sunday night to the trial', () => {
    const scenes = videos[0]?.scenes ?? [];
    expect(scenes.map((s) => s.sky).slice(0, 3)).toEqual(['night', 'dawn', 'day']);
    expect(scenes[0]?.narration).toBe(en('demo.story.nightSay'));
    expect(scenes[0]?.mood).toBe('quiet');
    expect(scenes.at(-1)?.narration).toBe(en('demo.story.finaleSay', { days: 7 }));
    expect(scenes.at(-1)?.draw(6)).toContain('teacherhubpro.com');
  });

  it('shows the story’s own pictures, and only screens that were recorded', () => {
    const scenes = videos[0]?.scenes ?? [];
    const drawn = scenes.map((s) => s.draw(6));
    // One sentence, the class playing, the right answer, families, and seven languages.
    expect(scenes).toHaveLength(8);
    expect(drawn[2]).toContain(en('planner.day_Fri'));
    expect(drawn[3]).toContain('frames/en/livePlayer.png');
    expect(drawn[4]).toContain('frames/en/liveReveal.png');
    expect(drawn[4]).toContain('confetti');
    expect(drawn[5]).toContain('frames/en/parentPortal.png');
    expect(drawn[6]).toContain('Bonjour');
  });

  it('promises no more than the Prep Agent makes: one plan, one quiz and one note a week', () => {
    const week = videos[0]?.scenes[2]?.draw(6) ?? '';
    const times = (piece: 'piece1' | 'piece2' | 'piece4' | 'piece5') =>
      week.split(`</i>${en(`demo.story.${piece}`)}<`).length - 1;
    expect([times('piece1'), times('piece2'), times('piece4'), times('piece5')]).toEqual([
      1, 5, 1, 1,
    ]);
  });

  it('opens a chapter with its question, then walks it step by step', () => {
    const scenes = videos[1]?.scenes ?? [];
    expect(scenes).toHaveLength(4);
    expect(scenes[0]?.narration).toBe(
      `${en('demo.hooks.live')} ${en('demo.chapters.live.title')}. ${en('demo.chapters.live.intro')}`,
    );
    expect(scenes[0]?.draw(6)).toContain('thumbs/en/liveLobby.jpg');
    expect(scenes[1]?.narration).toBe(
      `${en('demo.steps.liveLobby.title')}. ${en('demo.steps.liveLobby.text')}`,
    );
    expect(scenes[1]?.draw(6)).toContain('frames/en/liveLobby.png');
    // It ends on a quiet logo: only the overview and the full tour invite to a trial.
    expect(scenes.at(-1)?.narration).toBe('');
    expect(scenes.at(-1)?.draw(4)).toContain('teacherhubpro.com');
    expect(scenes.at(-1)?.draw(4)).not.toContain(en('marketing.nav.startTrial'));
  });

  it('tells the whole tour in one film: the story, every chapter, and one invitation', () => {
    const [overview, live, families, full] = videos;
    const said = (plan: typeof full) => plan?.scenes.map((s) => s.narration) ?? [];
    expect(full?.title).toBe(en('demo.video.fullTitle'));
    expect(said(full)).toEqual([
      ...said(overview).slice(0, -1),
      ...said(live).slice(0, -1),
      ...said(families).slice(0, -1),
      en('demo.story.finaleSay', { days: 7 }),
    ]);
    // Each chapter is marked where it opens, so the player can jump to it.
    expect(full?.scenes.flatMap((s) => (s.opens === undefined ? [] : [s.opens]))).toEqual([
      en('demo.video.introTitle'),
      en('demo.chapters.live.title'),
      en('demo.chapters.families.title'),
    ]);
    // Its still is the class playing, not the overview's.
    expect(full?.scenes.filter((s) => s.still === true)).toHaveLength(1);
  });

  it('lets the camera travel over a screen whose whole page is the point', () => {
    const steps = [{ ...first, id: 'assistantSources', chapter: 'live' }];
    const chapter = planVideos({ ...manifest, steps }, 'en', 7)[1];
    expect(chapter?.scenes[1]?.draw(6)).not.toContain('class="spot"');
  });

  it('joins a title and its words the way the language writes sentences', () => {
    const zh = createTranslator('zh');
    const scene = planVideos({ ...manifest, locale: 'zh' }, 'zh', 7)[1]?.scenes[1];
    expect(scene?.narration).toBe(
      `${zh('demo.steps.liveLobby.title')}。${zh('demo.steps.liveLobby.text')}`,
    );
  });

  it('keeps a title that already ends a sentence as it is', () => {
    const fr = planVideos({ ...manifest, locale: 'fr' }, 'fr', 7);
    for (const scene of fr.flatMap((v) => v.scenes)) {
      expect(scene.narration).not.toMatch(/[.!?]\. /u);
    }
  });
});
