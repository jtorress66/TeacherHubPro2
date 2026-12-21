import type { AdaptedGameText, StudentId } from '@thp/domain';

const strings = (data: FormData, name: string): string[] =>
  data.getAll(name).filter((value) => typeof value === 'string');

const indexOf = (value: string): number => (/^\d+$/u.test(value) ? Number(value) : -1);

/**
 * The teacher's checked game version: each item (in the order of its hidden "item" fields) with
 * its text and choices; and the students who get it.
 */
export function parseGameAdaptationForm(data: FormData): {
  readonly text: AdaptedGameText;
  readonly studentIds: readonly StudentId[];
} {
  return {
    text: {
      items: strings(data, 'item').map((item) => {
        const text = data.get(`text.${item}`);
        return {
          index: indexOf(item),
          text: typeof text === 'string' ? text.trim() : '',
          options: strings(data, `option.${item}`).map((option) => option.trim()),
        };
      }),
    },
    studentIds: strings(data, 'student') as StudentId[],
  };
}
