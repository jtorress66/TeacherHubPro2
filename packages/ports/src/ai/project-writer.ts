import type {
  Language,
  MaterialSupportArea,
  ProjectContent,
  Result,
  StandardInfo,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/**
 * What a real-world project is drafted from: the class's subject and grade, the standards, the
 * teacher's angle, how many days and the language. Nothing about any student.
 */
export interface ProjectRequest {
  readonly subject: string | null;
  readonly grade: string | null;
  readonly standards: readonly Pick<StandardInfo, 'code' | 'description'>[];
  readonly angle: string | null;
  readonly days: number;
  readonly language: Language;
  /** Learning-support areas built into the project for the whole class (needs, never conditions). */
  readonly supports: readonly MaterialSupportArea[];
}

/** Drafts a real-world project (steps, materials, parts to hand in, rubric) for the teacher. */
export interface ProjectWriter {
  write(request: ProjectRequest): Promise<Result<ProjectContent, DraftError>>;
}
