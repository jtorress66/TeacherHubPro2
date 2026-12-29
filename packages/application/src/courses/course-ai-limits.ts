import { picturesMonthlyAllowance, sourcesMonthlyAllowance, type UserId } from '@thp/domain';
import type { Clock, CourseAiLedger, GenerationSourcesRepository } from '@thp/ports';

/** The start of the month, when each teacher's searches and illustrations come back. */
export const startOfMonth = (now: Date): Date =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

export interface CourseAiLeftDeps {
  readonly courseAi: Pick<CourseAiLedger, 'countSince'>;
  /** Searches for the AI assistant's materials count in the same allowance. */
  readonly sourceStore: Pick<GenerationSourcesRepository, 'countFreshSince'>;
  readonly clock: Clock;
}

export interface CourseAiLeft {
  readonly pictures: number;
  readonly sources: number;
}

/** What one teacher has left this month. */
export async function courseAiLeft(
  deps: CourseAiLeftDeps,
  teacherId: UserId,
): Promise<CourseAiLeft> {
  const since = startOfMonth(deps.clock.now());
  const [pictures, inCourses, elsewhere] = await Promise.all([
    deps.courseAi.countSince(teacherId, 'picture', since),
    deps.courseAi.countSince(teacherId, 'sources', since),
    deps.sourceStore.countFreshSince(teacherId, since),
  ]);
  return {
    pictures: Math.max(0, picturesMonthlyAllowance - pictures),
    sources: Math.max(0, sourcesMonthlyAllowance - inCourses - elsewhere),
  };
}
