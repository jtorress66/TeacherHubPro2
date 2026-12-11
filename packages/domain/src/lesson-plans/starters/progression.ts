import type { ActivityType } from '../weekly-plan.ts';

/** The days' activities most starters share: introduce, read, practise, check, share. */
export const progression: readonly (readonly ActivityType[])[] = [
  ['brainstorming', 'building_background', 'vocabulary'],
  ['guided_reading', 'oral_questions'],
  ['exercise_practice', 'other'],
  ['comprehension_questions', 'exercise_practice'],
  ['oral_questions', 'other'],
];
