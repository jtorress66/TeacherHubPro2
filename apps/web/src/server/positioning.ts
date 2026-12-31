import type { MessageKey } from '@thp/i18n';
import type { ArtName } from '../components/marketing-art.tsx';

// How the public site presents TeacherHubPro: one intelligent education operating system with six
// connected parts. The app keeps its simple names (Gradebook, Family portal); each part leads to
// the page of the feature that shows it.

export type PositionId =
  'planning' | 'progress' | 'interventions' | 'family' | 'intelligence' | 'growth';

export interface Position {
  readonly id: PositionId;
  readonly art: ArtName;
  readonly href: string;
  /** The simple name of the page it opens. */
  readonly page: MessageKey;
}

export const positions: readonly Position[] = [
  {
    id: 'planning',
    art: 'lesson_planner',
    href: '/features/lesson-planning',
    page: 'marketing.features.lesson-planning.title',
  },
  {
    id: 'progress',
    art: 'gradebook',
    href: '/features/gradebook',
    page: 'marketing.features.gradebook.title',
  },
  {
    id: 'interventions',
    art: 'interventions',
    href: '/features/interventions',
    page: 'marketing.features.interventions.title',
  },
  {
    id: 'family',
    art: 'families',
    href: '/features/family-portal',
    page: 'marketing.features.family-portal.title',
  },
  {
    id: 'intelligence',
    art: 'command_center',
    href: '/features/command-center',
    page: 'marketing.features.command-center.title',
  },
  { id: 'growth', art: 'learning', href: '/demo#growth', page: 'demo.chapters.growth.title' },
];

/** The headline's sentences, each shown on its own line. Joined, they are the same text. */
export const sentences = (text: string): readonly string[] =>
  text.split(/(?<=[.。]\s*)(?=[^\s.。])/u);
