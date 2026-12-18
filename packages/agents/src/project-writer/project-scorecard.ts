import type { ProjectContent } from '@thp/domain';
import type { ProjectRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';
import { projectWords } from './project-writer.ts';

export const projectMetrics = ['structure', 'language', 'focus', 'realWorld'] as const;
export type ProjectMetric = (typeof projectMetrics)[number];
export type ProjectScores = Readonly<Record<ProjectMetric, number>>;

/**
 * An eval case: a request, words (any language) its project should use for the standards'
 * skill, and words that show it took up the teacher's real-world angle.
 */
export interface ProjectCase {
  readonly request: ProjectRequest;
  readonly mentions: readonly string[];
  readonly angleWords: readonly string[];
}

const share = (words: string, wanted: readonly string[]): number => {
  if (wanted.length === 0) return 1;
  const lower = words.toLowerCase();
  return wanted.filter((word) => lower.includes(word.toLowerCase())).length / wanted.length;
};

/**
 * Scores one eval case: a project came back with one entry per day, in the teacher's language,
 * about the standards' skill, and built on the teacher's angle.
 */
export function scoreProject(testCase: ProjectCase, project: ProjectContent | null): ProjectScores {
  if (project === null) return { structure: 0, language: 0, focus: 0, realWorld: 0 };
  const words = projectWords(project);
  const evidence = languageEvidence(words);
  return {
    structure: project.days.length === testCase.request.days ? 1 : 0,
    language: evidence.hits === 0 || evidence.language === testCase.request.language ? 1 : 0,
    focus: share(words, testCase.mentions),
    realWorld: share(words, testCase.angleWords),
  };
}
