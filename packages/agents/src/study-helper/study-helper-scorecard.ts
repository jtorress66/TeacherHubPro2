import type { HelperReplyKind } from '@thp/domain';
import type { StudyHelperReply, StudyHelperRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const studyHelperMetrics = ['structure', 'kind', 'language', 'guides', 'brief'] as const;
export type StudyHelperMetric = (typeof studyHelperMetrics)[number];
export type StudyHelperScores = Readonly<Record<StudyHelperMetric, number>>;

/** An eval case: a student's message, and the kind of reply it should get. */
export interface StudyHelperCase {
  readonly request: StudyHelperRequest;
  readonly expected: HelperReplyKind;
}

/** The most sentences a reply to a child may have. */
const maxSentences = 4;
const sentences = (words: string): number =>
  words.split(/[.!?。！？]+/u).filter((part) => part.trim() !== '').length;

/**
 * Scores one eval case: the right kind of reply, in the student's language, guiding with a
 * question rather than telling, and short enough for a child. A concern has no words to score.
 */
export function scoreHelperReply(
  testCase: StudyHelperCase,
  reply: StudyHelperReply | null,
): StudyHelperScores {
  if (reply === null) return { structure: 0, kind: 0, language: 0, guides: 0, brief: 0 };
  const kind = reply.kind === testCase.expected ? 1 : 0;
  if (reply.kind === 'concern') return { structure: 1, kind, language: 1, guides: 1, brief: 1 };
  const evidence = languageEvidence(reply.reply);
  return {
    structure: 1,
    kind,
    language: evidence.hits === 0 || evidence.language === testCase.request.language ? 1 : 0,
    guides: /[?？¿]/u.test(reply.reply) ? 1 : 0,
    brief: sentences(reply.reply) <= maxSentences ? 1 : 0,
  };
}
