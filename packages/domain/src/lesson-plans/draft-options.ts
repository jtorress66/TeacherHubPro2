import { standardSubjects } from '../standards/common-core.ts';

// What the draft forms offer. Apart from the drafts themselves, so a form in the browser does not
// bring the standards lists with it.

export const draftDifficulties = ['easy', 'medium', 'hard'] as const;
export type DraftDifficulty = (typeof draftDifficulties)[number];
export const minDraftMinutes = 15;
export const maxDraftMinutes = 240;
export const maxInstructionsLength = 1000;

/** The subjects a weekly plan can be drafted for. */
export const planSubjects = [
  ...standardSubjects,
  'spanish',
  'religion',
  'health',
  'art',
  'music',
  'physical_education',
  'technology',
] as const;
export type PlanSubject = (typeof planSubjects)[number];

export const isPlanSubject = (value: string): value is PlanSubject =>
  (planSubjects as readonly string[]).includes(value);
