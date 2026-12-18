import type { HelperReplyKind, Language, Result, StandardInfo } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** One line of the conversation so far. */
export interface HelperLine {
  readonly from: 'student' | 'helper';
  readonly text: string;
}

/**
 * A student's question about one of the class's standards. Nothing identifies the student: no
 * name, ID, grade or skill level, and personal details are removed from their words.
 */
export interface StudyHelperRequest {
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: Language;
  /** The standard the student chose. */
  readonly topic: Pick<StandardInfo, 'code' | 'description'>;
  /** The class's current standards: the helper stays within them. */
  readonly standards: readonly Pick<StandardInfo, 'code' | 'description'>[];
  /** The student's open assignment questions, whose answers the helper must not give. */
  readonly avoid: readonly string[];
  readonly history: readonly HelperLine[];
  readonly message: string;
}

export interface StudyHelperReply {
  readonly kind: HelperReplyKind;
  readonly reply: string;
}

/** Guides a student with hints and questions, never handing over answers. */
export interface StudyHelperWriter {
  reply(request: StudyHelperRequest): Promise<Result<StudyHelperReply, DraftError>>;
}
