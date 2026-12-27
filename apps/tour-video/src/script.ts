import { planWeekdays } from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import type { Manifest } from './manifest.ts';
import type { SpeechMood } from './narrator.ts';
import type { SkyMoment } from './stage/film-page.ts';
import {
  crowdScene,
  dawnScene,
  finaleScene,
  helloScene,
  nightScene,
  ringScene,
  screenScene,
  weekScene,
  type Thumb,
} from './stage/scenes.ts';
import { accentParts, type Headline } from './stage/text.ts';

// What each film shows and says, scene by scene. The overview tells a story, from Sunday night to
// a week that is ready; each chapter opens with a question and then shows its screens in the
// /demo page's own words. The full tour is all of them in one film, with one invitation at its end. The captions say exactly what the voice says.

export interface Scene {
  /** What the voice says; empty for a scene that only shows. */
  readonly narration: string;
  /** How the line is said; the narrator's usual voice without one. */
  readonly mood?: SpeechMood;
  readonly sky: SkyMoment['sky'];
  /** Turns the sky's colours, so each chapter has its own light. */
  readonly hue: number;
  /** In a film of several chapters, the name of the one this scene opens. */
  readonly opens?: string;
  /** The film's still picture is taken here. */
  readonly still?: boolean;
  /** Draws the scene once its length is known. */
  readonly draw: (seconds: number) => string;
}

export interface VideoPlan {
  /** `overview`, `chapter-{id}` or `full`; also the file name. */
  readonly id: string;
  readonly title: string;
  /** For the video site: what it shows, that its students are made up, and the tour's link. */
  readonly description: string;
  readonly scenes: readonly Scene[];
}

/** Where the stage finds a language's pictures, inside the frames folder. */
export const framePath = (locale: Locale, step: string): string => `frames/${locale}/${step}.png`;
export const thumbPath = (locale: Locale, step: string): string => `thumbs/${locale}/${step}.jpg`;

/** The overview's story after its opening: each line, and the screen it is about if there is one. */
const story = [
  { line: 'prep', step: null },
  { line: 'review', step: 'prepReview' },
  { line: 'standards', step: 'curriculumMap' },
  { line: 'create', step: 'assistantResult' },
  { line: 'lesson', step: 'presentationLive' },
  { line: 'play', step: null },
  { line: 'reveal', step: 'liveReveal' },
  { line: 'grading', step: 'aiGrading' },
  { line: 'skills', step: 'skillGroups' },
  { line: 'families', step: 'parentPortal' },
  { line: 'languages', step: null },
  { line: 'leaders', step: 'schoolOverview' },
] as const;
type StoryLine = (typeof story)[number]['line'];

/**
 * What the Prep Agent makes, on the day it is for: the week's plan first, slides and a worksheet
 * every day, and the quiz and the note home at the end (packages/domain/src/prep).
 */
function madeFor(day: (typeof planWeekdays)[number]): readonly (1 | 2 | 3 | 4 | 5)[] {
  if (day === 'Mon') return [1, 2, 3];
  return day === 'Fri' ? [2, 3, 4, 5] : [2, 3];
}

/** Screens whose point is the whole page: the camera travels over them. */
const wholePage: ReadonlySet<string> = new Set(['assistantSources', 'presentation']);

/** Chapters' lights, a small turn of the colour wheel apart. */
const hueOf = (index: number): number => [0, 26, -22, 44, -38, 14][index % 6] ?? 0;

/** Lines said one after another; Chinese sets no space between sentences. */
const spoken = (locale: Locale, ...lines: readonly string[]): string =>
  lines
    .map((line) => (/[.!?。！？]$/u.test(line) ? line : `${line}${locale === 'zh' ? '。' : '.'}`))
    .join(locale === 'zh' ? '' : ' ');

/** The overview, one film per chapter and the full tour, for one language. */
export function planVideos(manifest: Manifest, locale: Locale, trialDays: number): VideoPlan[] {
  const t = createTranslator(locale);
  const say = (key: string) => t(key as MessageKey);
  const stepOf = new Map(manifest.steps.map((step) => [step.id, step]));
  const headline = (text: string) => accentParts(text, locale);
  const thumbsOf = (steps: Manifest['steps']): Thumb[] =>
    steps.map((step) => ({ image: thumbPath(locale, step.id), device: step.device }));
  const madeUp = t('demo.video.madeUp');

  const screen = (
    step: Manifest['steps'][number],
    index: number,
    words: { readonly show: string; readonly narration: string },
    hue: number,
  ): Scene => ({
    narration: words.narration,
    sky: 'day',
    hue,
    draw: (seconds) =>
      screenScene({
        headline: headline(words.show),
        image: framePath(locale, step.id),
        device: step.device,
        focus: wholePage.has(step.id) ? null : step.focus,
        seconds,
        side: index % 2 === 0 ? 1 : -1,
        cheer: step.id === 'liveReveal',
      }),
  });
  /** The story's own pictures, for lines that no single screen can show. */
  const drawn: Partial<Record<StoryLine, (show: Headline, seconds: number) => string>> = {
    prep: (show, seconds) =>
      weekScene({
        headline: show,
        sentence: t('demo.story.sentence'),
        days: planWeekdays.map((day) => ({
          name: t(`planner.day_${day}`),
          pieces: madeFor(day).map((n) => ({
            name: t(`demo.story.piece${String(n) as '1'}`),
            kind: n,
          })),
        })),
        seconds,
      }),
    play: (show) => crowdScene({ headline: show, image: framePath(locale, 'livePlayer') }),
    languages: (show) => helloScene(show),
  };
  const ending = {
    address: 'teacherhubpro.com',
    footer: madeUp,
    thumbs: thumbsOf(manifest.steps),
  };
  /** The invitation to a free trial. */
  const finale: Scene = {
    narration: t('demo.story.finaleSay', { days: trialDays }),
    sky: 'day',
    hue: 0,
    draw: () =>
      finaleScene({
        ...ending,
        title: headline(t('demo.video.outroTitle', { days: trialDays })),
        button: t('marketing.nav.startTrial'),
      }),
  };
  /** A chapter's quiet ending: only the name. */
  const signOff = (hue: number): Scene => ({
    narration: '',
    sky: 'day',
    hue,
    draw: () =>
      finaleScene({ ...ending, title: { lead: '', accent: 'TeacherHubPro' }, button: null }),
  });
  const describe = (text: string) =>
    `${text}

${madeUp}
https://teacherhubpro.com/${locale}/demo`;

  const overview = {
    id: 'overview',
    title: t('demo.video.introTitle'),
    description: describe(t('demo.metaDescription')),
    scenes: [
      {
        narration: t('demo.story.nightSay'),
        mood: 'quiet' as const,
        sky: 'night' as const,
        hue: 0,
        draw: (seconds: number) =>
          nightScene({
            clock: t('demo.story.clock'),
            title: t('demo.story.nightShow'),
            papers: ([1, 2, 3, 4, 5] as const).map((n) => t(`demo.story.paper${String(n) as '1'}`)),
            seconds,
          }),
      },
      {
        narration: t('demo.story.dawnSay'),
        mood: 'hopeful' as const,
        sky: 'dawn' as const,
        hue: 0,
        draw: () => dawnScene({ title: headline(t('demo.story.dawnShow')), name: 'TeacherHubPro' }),
      },
      ...story.flatMap(({ line, step }, index) => {
        const show = say(`demo.story.${line}Show`);
        const narration = say(`demo.story.${line}Say`);
        const draw = drawn[line];
        if (draw !== undefined) {
          const picture = (seconds: number) => draw(headline(show), seconds);
          return [
            { narration, sky: 'day' as const, hue: 0, still: line === 'play', draw: picture },
          ];
        }
        const shown = step === null ? undefined : stepOf.get(step);
        return shown === undefined ? [] : [screen(shown, index, { show, narration }, 0)];
      }),
    ],
  };

  const chapters = manifest.chapters.map((chapter, chapterIndex) => {
    const title = say(`demo.chapters.${chapter.id}.title`);
    const intro = say(`demo.chapters.${chapter.id}.intro`);
    const question = say(`demo.hooks.${chapter.id}`);
    const steps = manifest.steps.filter((step) => step.chapter === chapter.id);
    const hue = hueOf(chapterIndex);
    return {
      id: `chapter-${chapter.id}`,
      name: title,
      title: `TeacherHubPro: ${title}`,
      description: describe(intro),
      hue,
      scenes: [
        {
          narration: spoken(locale, question, title, intro),
          sky: 'day' as const,
          hue,
          draw: (seconds: number) =>
            ringScene({
              kicker: t('demo.chapterNumber', { n: chapterIndex + 1 }),
              question: headline(question),
              title,
              footer: madeUp,
              thumbs: thumbsOf(steps),
              seconds,
            }),
        },
        ...steps.map((step, index) => {
          const show = say(`demo.steps.${step.id}.title`);
          const narration = spoken(locale, show, say(`demo.steps.${step.id}.text`));
          return screen(step, index, { show, narration }, hue);
        }),
      ],
    };
  });

  /** A film's scenes as a chapter of the full tour, marked where it opens. */
  const within = (name: string, scenes: readonly Scene[]): Scene[] =>
    scenes.map((scene, i) => (i === 0 ? { ...scene, opens: name } : scene));
  const film = ({ id, title, description }: Omit<VideoPlan, 'scenes'>, scenes: Scene[]) => ({
    id,
    title,
    description,
    scenes,
  });
  return [
    film(overview, [...overview.scenes.map((scene) => ({ ...scene, still: false })), finale]),
    ...chapters.map((chapter) => film(chapter, [...chapter.scenes, signOff(chapter.hue)])),
    film(
      {
        id: 'full',
        title: t('demo.video.fullTitle'),
        description: describe(t('demo.metaDescription')),
      },
      [
        ...within(overview.title, overview.scenes),
        ...chapters.flatMap((chapter) => within(chapter.name, chapter.scenes)),
        finale,
      ],
    ),
  ];
}
