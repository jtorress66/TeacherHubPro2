import type { ArtName } from '../components/marketing-art.tsx';

/** The features the site shows as cards, each with a page to read more. */
export const featureCards: readonly { key: ArtName; href: string }[] = [
  { key: 'lesson_planner', href: '/features/lesson-planning' },
  { key: 'courses', href: '/features/courses' },
  { key: 'ai_assistant', href: '/features/ai-tools' },
  { key: 'presentations', href: '/features/presentations' },
  { key: 'gradebook', href: '/features/gradebook' },
  { key: 'attendance', href: '/features/attendance' },
  { key: 'assignments', href: '/features/online-tests' },
  { key: 'games', href: '/features/games' },
  { key: 'learning', href: '/features/learning-paths' },
  { key: 'interventions', href: '/features/interventions' },
  { key: 'families', href: '/features/family-portal' },
  { key: 'command_center', href: '/features/command-center' },
  { key: 'prep_agent', href: '/features/prep-agent' },
  { key: 'schools', href: '/enterprise' },
];

export type FeatureKey =
  | 'lesson_planner'
  | 'courses'
  | 'ai_assistant'
  | 'presentations'
  | 'gradebook'
  | 'attendance'
  | 'assignments'
  | 'games'
  | 'learning'
  | 'interventions'
  | 'families'
  | 'command_center'
  | 'prep_agent'
  | 'schools';
