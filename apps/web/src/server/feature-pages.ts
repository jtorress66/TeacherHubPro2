import type { ArtName } from '../components/marketing-art.tsx';
import { tourSteps, type TourChapterId, type TourStepId } from './demo-tour.ts';
import type { FeatureSlug } from './marketing-pages.ts';

// What each feature page shows besides its words: the product tour's narrated videos and
// screenshots for that feature, a picture for each point, and three related features.

interface FeaturePageDefinition {
  /** The tour chapters whose videos play on the page, in order. */
  readonly chapters: readonly TourChapterId[];
  /** The screenshots to walk through; every step of the chapters when left out. */
  readonly steps?: readonly TourStepId[];
  readonly art: readonly [ArtName, ArtName, ArtName, ArtName];
  readonly related: readonly [FeatureSlug, FeatureSlug, FeatureSlug];
}

const pages: Readonly<Record<FeatureSlug, FeaturePageDefinition>> = {
  'prep-agent': {
    chapters: ['prep'],
    art: ['prep_agent', 'presentations', 'check', 'families'],
    related: ['lesson-planning', 'presentations', 'family-portal'],
  },
  'lesson-planning': {
    chapters: ['planning'],
    art: ['lesson_planner', 'ai_assistant', 'check', 'command_center'],
    related: ['prep-agent', 'presentations', 'ai-tools'],
  },
  presentations: {
    chapters: ['presentations'],
    art: ['presentations', 'ai_assistant', 'games', 'link'],
    related: ['prep-agent', 'games', 'lesson-planning'],
  },
  'ai-tools': {
    chapters: ['assistant'],
    art: ['ai_assistant', 'assignments', 'check', 'learning'],
    related: ['online-tests', 'prep-agent', 'learning-paths'],
  },
  games: {
    chapters: ['games', 'live'],
    art: ['games', 'check', 'presentations', 'gradebook'],
    related: ['presentations', 'learning-paths', 'online-tests'],
  },
  'learning-paths': {
    chapters: ['learning'],
    art: ['learning', 'check', 'ai_assistant', 'command_center'],
    related: ['games', 'command-center', 'online-tests'],
  },
  attendance: {
    chapters: ['classes'],
    art: ['attendance', 'lock', 'gradebook', 'command_center'],
    related: ['command-center', 'gradebook', 'family-portal'],
  },
  'command-center': {
    chapters: ['start'],
    steps: ['commandCenter', 'insights'],
    art: ['command_center', 'assignments', 'shield', 'lesson_planner'],
    related: ['attendance', 'learning-paths', 'gradebook'],
  },
  'online-tests': {
    chapters: ['assignments'],
    art: ['assignments', 'link', 'families', 'check'],
    related: ['gradebook', 'ai-tools', 'games'],
  },
  gradebook: {
    chapters: ['gradebook'],
    art: ['gradebook', 'check', 'lesson_planner', 'shield'],
    related: ['online-tests', 'attendance', 'family-portal'],
  },
  'family-portal': {
    chapters: ['families'],
    art: ['families', 'schools', 'check', 'link'],
    related: ['gradebook', 'attendance', 'prep-agent'],
  },
  workflow: {
    chapters: ['start'],
    art: ['schools', 'command_center', 'families', 'prep_agent'],
    related: ['command-center', 'prep-agent', 'attendance'],
  },
};

export interface FeaturePage {
  readonly chapters: readonly TourChapterId[];
  readonly steps: readonly TourStepId[];
  readonly art: readonly [ArtName, ArtName, ArtName, ArtName];
  readonly related: readonly FeatureSlug[];
}

/** Every screen of the given tour chapters, in tour order. */
export const stepsOf = (chapters: readonly TourChapterId[]): TourStepId[] =>
  tourSteps.filter((step) => chapters.includes(step.chapter)).map((step) => step.id);

/** A feature page's videos, screenshots, pictures and related features. */
export function featurePage(slug: FeatureSlug): FeaturePage {
  const page = pages[slug];
  const steps = page.steps ?? stepsOf(page.chapters);
  return { chapters: page.chapters, steps, art: page.art, related: page.related };
}

export const featurePoints = ['1', '2', '3', '4'] as const;
export const featureQuestions = ['1', '2', '3', '4'] as const;
