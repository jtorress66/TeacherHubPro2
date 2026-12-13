import {
  anonymousLesson,
  isLanguage,
  ok,
  type AnonymousLesson,
  type Job,
  type JobFailure,
  type JobId,
  type Language,
  type LessonParticipantId,
  type LessonSession,
  type LessonSessionId,
  type MisconceptionSummary,
  type Result,
  type SchoolId,
  type User,
} from '@thp/domain';
import type {
  Clock,
  JobQueue,
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
  MisconceptionWriter,
  SampleSchoolRepository,
  SchoolRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { findOwnLessonSession, type LessonSessionRef } from './lesson-sessions.ts';

export const lessonMisconceptionsJobKind = 'lesson.misconceptions';

interface MisconceptionsPayload {
  readonly sessionId: LessonSessionId;
  /** The teacher's language, used when the slides carry none of their own. */
  readonly language: Language;
}

/** The job's result: the AI's draft and who each student number is (ids, never names). */
interface MisconceptionsResult {
  readonly sessionId: LessonSessionId;
  readonly summary: MisconceptionSummary;
  readonly students: AnonymousLesson['students'];
}

interface LessonAnswersDeps {
  readonly lessonSessions: LessonSessionRepository;
  readonly lessonParticipants: LessonParticipantRepository;
  readonly lessonResponses: LessonResponseRepository;
}

async function anonymousAnswers(
  deps: LessonAnswersDeps,
  schoolId: SchoolId,
  session: LessonSession,
): Promise<AnonymousLesson> {
  const people = await deps.lessonParticipants.listBySession(schoolId, session.id);
  const responses = await deps.lessonResponses.listBySession(schoolId, session.id);
  return anonymousLesson(session.slides, people, responses);
}

/**
 * Asks the AI what the class seems to have misunderstood in one of the teacher's finished
 * lessons. Needs AI access and at least one answer the teacher kept.
 */
export class RequestLessonMisconceptions {
  constructor(
    private readonly deps: LessonAnswersDeps & {
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: LessonSessionRef): Promise<Result<Job, UseCaseError>> {
    const found = await findOwnLessonSession(this.deps.lessonSessions, input);
    if (!found.ok) return found;
    const session = found.value;
    if (session.status !== 'ended') return fail('lesson_not_ended');
    const lesson = await anonymousAnswers(this.deps, session.schoolId, session);
    if (lesson.slides.length === 0) return fail('no_answers');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: MisconceptionsPayload = {
      sessionId: session.id,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: lessonMisconceptionsJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the summary from the lesson's answers as they are when the job runs: numbered
 * students, the activity prompts and right answers, in the slides' language or the teacher's.
 */
export class LessonMisconceptionsHandler implements JobHandler {
  readonly kind = lessonMisconceptionsJobKind;

  constructor(
    private readonly deps: LessonAnswersDeps & {
      readonly misconceptionWriter: MisconceptionWriter;
    },
  ) {}

  async handle(job: Job): Promise<Result<MisconceptionsResult, { readonly code: JobFailure }>> {
    const { sessionId, language } = job.payload as MisconceptionsPayload;
    const session = await this.deps.lessonSessions.findById(job.schoolId, sessionId);
    if (session === null) return { ok: false, error: { code: 'failed' } };
    const lesson = await anonymousAnswers(this.deps, job.schoolId, session);
    if (lesson.slides.length === 0) return { ok: false, error: { code: 'failed' } };
    const summary = await this.deps.misconceptionWriter.summarize({
      language: isLanguage(session.language) ? session.language : language,
      title: session.title,
      studentCount: lesson.studentCount,
      slides: lesson.slides,
    });
    if (!summary.ok) return summary;
    return ok({ sessionId: session.id, summary: summary.value, students: lesson.students });
  }
}

/** The finished draft, with each student number's first name, for the lesson's teacher only. */
export interface LessonMisconceptions {
  readonly session: LessonSession;
  readonly summary: MisconceptionSummary;
  readonly students: readonly { readonly number: number; readonly name: string }[];
}

export class GetLessonMisconceptions {
  constructor(
    private readonly deps: {
      readonly jobs: JobQueue;
      readonly lessonSessions: LessonSessionRepository;
      readonly lessonParticipants: LessonParticipantRepository;
    },
  ) {}

  async execute(input: {
    actor: User;
    jobId: JobId;
  }): Promise<Result<LessonMisconceptions, UseCaseError>> {
    const job = await this.deps.jobs.findForOwner(
      input.actor.schoolId,
      input.actor.id,
      input.jobId,
    );
    if (job?.kind !== lessonMisconceptionsJobKind || job.status !== 'completed') {
      return fail('not_found');
    }
    const result = job.result as MisconceptionsResult;
    const found = await findOwnLessonSession(this.deps.lessonSessions, {
      actor: input.actor,
      sessionId: result.sessionId,
    });
    if (!found.ok) return fail('not_found');
    const people = await this.deps.lessonParticipants.listBySession(
      found.value.schoolId,
      found.value.id,
    );
    const names = new Map<LessonParticipantId, string>(people.map((p) => [p.id, p.firstName]));
    return ok({
      session: found.value,
      summary: result.summary,
      students: result.students.map((s) => ({
        number: s.number,
        name: names.get(s.participantId) ?? '',
      })),
    });
  }
}
