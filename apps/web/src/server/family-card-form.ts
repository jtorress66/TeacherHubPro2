import {
  familyCardLimits,
  isLanguage,
  type FamilyCardEdits,
  type FamilyCardTextEdits,
  type Language,
} from '@thp/domain';
import type { SubmittedValues } from './form-values.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const texts = (data: FormData, key: string): string[] =>
  data.getAll(key).filter((value): value is string => typeof value === 'string');

/** The card as the teacher sent it; a blank step is dropped when the card is checked. */
export const familyCardEdits = (data: FormData): FamilyCardEdits => ({
  title: text(data, 'title'),
  meaning: text(data, 'meaning'),
  steps: texts(data, 'step'),
  minutes: Number(text(data, 'minutes')),
});

/** The translations the teacher checked, one per language the form showed. */
export const translationEdits = (
  data: FormData,
): (FamilyCardTextEdits & { readonly language: Language })[] =>
  texts(data, 'translationLanguage')
    .filter(isLanguage)
    .map((language) => {
      const field = `translation.${language}`;
      return {
        language,
        title: text(data, `${field}.title`),
        meaning: text(data, `${field}.meaning`),
        steps: texts(data, `${field}.step`),
      };
    });

export const familyCardIntents = ['save', 'translate', 'share', 'stop'] as const;
export type FamilyCardIntent = (typeof familyCardIntents)[number];

/** The button the teacher pressed; every one saves the form first. */
export const familyCardIntent = (data: FormData): FamilyCardIntent =>
  familyCardIntents.find((intent) => intent === data.get('intent')) ?? 'save';

const listOf = (value: string | readonly string[] | undefined): readonly string[] =>
  value === undefined ? [] : typeof value === 'string' ? [value] : value;

/**
 * The form's step boxes: what the teacher sent when the form came back with a problem, otherwise
 * the card's steps; blank boxes fill it up to the most a card may have.
 */
export function stepRows(
  steps: readonly string[],
  sent?: SubmittedValues,
  name = 'step',
): string[] {
  const rows = [...(sent === undefined ? steps : listOf(sent[name]))].slice(
    0,
    familyCardLimits.steps.max,
  );
  while (rows.length < familyCardLimits.steps.max) rows.push('');
  return rows;
}
