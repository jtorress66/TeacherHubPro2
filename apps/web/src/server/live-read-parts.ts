import type { LiveQuestion } from '@thp/domain';

/** The `data-read-part` of the question's text; each answer's is its position. */
export const questionPart = 'question';

/**
 * A live question as read-aloud says it: the question, then each answer to tap. A blank (___) is a
 * pause, not a row of underscores.
 */
export function liveReadParts(
  question: LiveQuestion,
  words: { readonly true: string; readonly false: string },
): { readonly key: string; readonly text: string }[] {
  const said = (option: string) =>
    question.style === 'true_false' ? words[option === 'true' ? 'true' : 'false'] : option;
  return [
    { key: questionPart, text: question.prompt },
    ...question.options.map((option, index) => ({ key: String(index), text: said(option) })),
  ].map((part) => ({ ...part, text: part.text.replace(/_{2,}/gu, '…') }));
}
