import type { AnonymousSlide, MisconceptionSummary } from '@thp/domain';
import type { MisconceptionRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const misconceptionMetrics = ['structure', 'language', 'grounded', 'catches'] as const;
export type MisconceptionMetric = (typeof misconceptionMetrics)[number];
export type MisconceptionScores = Readonly<Record<MisconceptionMetric, number>>;

/** Share of wrong answers at which a quick check clearly shows a misunderstanding. */
const missedShare = 0.4;

/** A quick check that at least two students answered and many got wrong. */
const wasMissed = (slide: AnonymousSlide): boolean => {
  if (slide.kind !== 'quick_check' || slide.answers.length < 2) return false;
  const wrong = slide.answers.filter((a) => a.answer !== slide.rightAnswer).length;
  return wrong / slide.answers.length >= missedShare;
};

const share = (count: number, total: number) => (total === 0 ? 1 : count / total);

/**
 * Scores one eval case: points only about slides and students the answers support, in the
 * lesson's language, and every quick check that many students missed is caught.
 */
export function scoreMisconceptions(
  request: MisconceptionRequest,
  summary: MisconceptionSummary | null,
): MisconceptionScores {
  if (summary === null) return { structure: 0, language: 0, grounded: 0, catches: 0 };
  const { misunderstandings, strengths } = summary;
  const texts = [
    ...misunderstandings.flatMap((m) => [m.idea, m.evidence, m.reteach]),
    ...strengths,
  ];
  const evidence = languageEvidence(texts.join('\n'));
  const grounded = misunderstandings.filter((m) => {
    const slide = request.slides.find((s) => s.slide === m.slide);
    const answered = new Set(slide?.answers.map((a) => a.student));
    return slide !== undefined && m.students.every((student) => answered.has(student));
  }).length;
  const missed = request.slides.filter(wasMissed);
  const caught = missed.filter((slide) => misunderstandings.some((m) => m.slide === slide.slide));
  return {
    structure: 1,
    language: evidence.hits === 0 || evidence.language === request.language ? 1 : 0,
    grounded: share(grounded, misunderstandings.length),
    catches: share(caught.length, missed.length),
  };
}
