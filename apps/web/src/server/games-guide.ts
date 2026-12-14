import { defaultGameModes, type ContentKind, type GameModeId } from '@thp/domain';
import type { TourStepId } from './demo-tour.ts';

// The games guide (/help/games): its sections in order, each a list of blocks. The words live in
// the `gamesGuide` catalogs; a block names its keys there (without the `gamesGuide.` prefix).

export type GuideBlock =
  | { readonly kind: 'text'; readonly key: string }
  | { readonly kind: 'list'; readonly keys: readonly string[] }
  | { readonly kind: 'steps'; readonly keys: readonly string[] }
  | { readonly kind: 'picture'; readonly step: TourStepId }
  | { readonly kind: 'modes' }
  | { readonly kind: 'faq'; readonly count: number };

export interface GuideSection {
  readonly id: string;
  readonly blocks: readonly GuideBlock[];
}

const text = (key: string): GuideBlock => ({ kind: 'text', key });
const list = (...keys: string[]): GuideBlock => ({ kind: 'list', keys });
const steps = (prefix: string, count: number): GuideBlock => ({
  kind: 'steps',
  keys: Array.from({ length: count }, (_, index) => `${prefix}${String(index + 1)}`),
});
const picture = (step: TourStepId): GuideBlock => ({ kind: 'picture', step });

export const faqCount = 8;

export const guideSections: readonly GuideSection[] = [
  {
    id: 'bigPicture',
    blocks: [
      text('bigPicture1'),
      text('bigPicture2'),
      list('way_own', 'way_live', 'way_homework'),
      text('bigPicture3'),
    ],
  },
  { id: 'modes', blocks: [text('modesIntro'), { kind: 'modes' }, text('modesAll')] },
  {
    id: 'make',
    blocks: [
      steps('make', 6),
      picture('gameBuilder'),
      text('makeTypes'),
      picture('questionTypes'),
      text('makeExplanations'),
      picture('aiExplanations'),
    ],
  },
  {
    id: 'own',
    blocks: [
      steps('own', 4),
      picture('gameReview'),
      text('ownPractise'),
      picture('practiseMistakes'),
      text('ownAnswers'),
    ],
  },
  {
    id: 'live',
    blocks: [
      text('liveIntro'),
      steps('live', 6),
      picture('liveLobby'),
      picture('livePlayer'),
      picture('liveReveal'),
      picture('liveTeams'),
      text('liveNote'),
    ],
  },
  {
    id: 'homework',
    blocks: [steps('homework', 5), picture('homework'), text('homeworkGrading')],
  },
  {
    id: 'grading',
    blocks: [
      text('gradingIntro'),
      steps('grading', 3),
      text('rulesTitle'),
      list('rule1', 'rule2', 'rule3', 'rule4'),
    ],
  },
  {
    id: 'see',
    blocks: [text('seeStudents'), list('student1', 'student2', 'student3'), text('seeFamilies')],
  },
  { id: 'faq', blocks: [{ kind: 'faq', count: faqCount }] },
];

/** Modes whose students get "Practise what I missed" (time attack practises without its clock). */
export const practisedModes: ReadonlySet<GameModeId> = new Set<GameModeId>([
  'quiz',
  'time_attack',
  'true_false',
  'fill_blanks',
  'matching',
  'flashcards',
]);

/** Modes a live game can run in, one question at a time. */
export const liveModeIds: ReadonlySet<GameModeId> = new Set<GameModeId>(['quiz', 'true_false']);

export interface ModeRow {
  readonly id: GameModeId;
  readonly kind: ContentKind;
  readonly practise: boolean;
  readonly live: boolean;
}

/** One row per game mode, in the order the app lists them. */
export const modeRows: readonly ModeRow[] = defaultGameModes.all().map((mode) => ({
  id: mode.id,
  kind: mode.kind,
  practise: practisedModes.has(mode.id),
  live: liveModeIds.has(mode.id),
}));

type BlockOf<K extends GuideBlock['kind']> = Extract<GuideBlock, { readonly kind: K }>;

/** The catalog keys each kind of block reads. A new kind is a new entry. */
const keysOf: { readonly [K in GuideBlock['kind']]: (block: BlockOf<K>) => readonly string[] } = {
  text: (block) => [block.key],
  list: (block) => block.keys,
  steps: (block) => block.keys,
  picture: () => [],
  modes: () => [],
  faq: (block) =>
    Array.from({ length: block.count }, (_, index) => [
      `q${String(index + 1)}`,
      `a${String(index + 1)}`,
    ]).flat(),
};

const blockKeys = (block: GuideBlock): readonly string[] =>
  (keysOf[block.kind] as (block: GuideBlock) => readonly string[])(block);

/** Every catalog key the guide uses, for the test that checks they exist. */
export const guideKeys = (): string[] => [
  ...guideSections.flatMap((section) => [
    `${section.id}Title`,
    ...section.blocks.flatMap(blockKeys),
  ]),
  ...modeRows.map((row) => `mode_${row.id}`),
];
