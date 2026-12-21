import type { AdaptedText, QuestionId, StudentId } from '@thp/domain';

const strings = (data: FormData, name: string): string[] =>
  data.getAll(name).filter((value) => typeof value === 'string');

const textOrNull = (value: FormDataEntryValue | null): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/**
 * The teacher's checked version: the assignment's instructions, then each question (in the order
 * of its hidden "question" fields) with its prompt, instructions and choices; and the students.
 */
export function parseAdaptationForm(data: FormData): {
  readonly text: AdaptedText;
  readonly studentIds: readonly StudentId[];
} {
  return {
    text: {
      instructions: textOrNull(data.get('instructions')),
      questions: strings(data, 'question').map((id) => ({
        id: id as QuestionId,
        prompt: textOrNull(data.get(`prompt.${id}`)) ?? '',
        instructions: textOrNull(data.get(`instructions.${id}`)),
        options: strings(data, `option.${id}`).map((option) => option.trim()),
      })),
    },
    studentIds: strings(data, 'student') as StudentId[],
  };
}
