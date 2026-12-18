import type {
  Coaching,
  GrowthFocus,
  Language,
  ReflectionAnswers,
  Result,
  StandardInfo,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/**
 * What the growth coach reads: the teacher's three answers with students' names already taken
 * out, the focus of the goal they linked, and the lesson's subject, grade and standards.
 * Nothing about any student's grades.
 */
export interface CoachRequest {
  readonly answers: ReflectionAnswers;
  readonly focus: GrowthFocus | null;
  readonly lesson: {
    readonly subject: string | null;
    readonly grade: string | null;
    readonly standards: readonly Pick<StandardInfo, 'code' | 'description'>[];
  } | null;
  readonly language: Language;
}

/** Answers a teacher's lesson reflection with strengths, strategies and one next step. */
export interface ReflectionCoach {
  coach(request: CoachRequest): Promise<Result<Coaching, DraftError>>;
}
