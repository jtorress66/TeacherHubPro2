import type { ClassId, FamilyCardId, SchoolId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';

/** How long each part of a family card may be, and how many cards a family sees. */
export const familyCardLimits = {
  title: 80,
  meaning: 400,
  step: 200,
  steps: { min: 1, max: 5 },
  minutes: { min: 5, max: 30 },
  shown: 6,
} as const;

/** The words of a card: what is translated for families. */
export interface FamilyCardText {
  /** The skill in plain words, such as "Comparing fractions". */
  readonly title: string;
  /** What the skill means, in a sentence or two a family reads easily. */
  readonly meaning: string;
  /** "Try this at home": short steps with things found at home. */
  readonly steps: readonly string[];
}

export interface FamilyCardContent extends FamilyCardText {
  /** About how long the home activity takes. */
  readonly minutes: number;
}

export interface FamilyCardTranslation extends FamilyCardText {
  readonly language: Language;
}

/** The AI's translations of one version of the card's words (`source`); new words drop them. */
export interface FamilyCardTranslations {
  readonly status: 'running' | 'ready' | 'failed';
  readonly languages: readonly Language[];
  readonly source: FamilyCardText;
  readonly items: readonly FamilyCardTranslation[];
}

/**
 * TeacherHubPro 2.0: one standard of a class explained for families, with an activity to try
 * at home. The AI drafts it and the teacher edits it; families see it only once it is shared.
 * It describes the skill, never a student.
 */
export interface FamilyCard extends FamilyCardContent {
  readonly id: FamilyCardId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly standard: string;
  /** The language the card is written in. */
  readonly language: Language;
  readonly translations: FamilyCardTranslations | null;
  /** When the teacher shared it with families; null while it is a draft or after they stop. */
  readonly sharedAt: Date | null;
  readonly updatedAt: Date;
}

export type FamilyCardFacts = Pick<
  FamilyCard,
  'id' | 'schoolId' | 'classId' | 'standard' | 'language'
>;

/** A card's words as the teacher or the AI sent them, before checking. */
export interface FamilyCardTextEdits {
  readonly title: string;
  readonly meaning: string;
  readonly steps: readonly string[];
}

export interface FamilyCardEdits extends FamilyCardTextEdits {
  readonly minutes: number;
}

function checkSteps(steps: readonly string[]): Result<string[], ValidationError> {
  const filled = steps.map((step) => step.trim()).filter((step) => step !== '');
  if (filled.length < familyCardLimits.steps.min) return invalid('steps', 'required');
  if (filled.length > familyCardLimits.steps.max) return invalid('steps', 'too_long');
  if (filled.some((step) => step.length > familyCardLimits.step)) {
    return invalid('steps', 'too_long');
  }
  return ok(filled);
}

export function checkFamilyCardText(
  edits: FamilyCardTextEdits,
): Result<FamilyCardText, ValidationError> {
  const title = requiredText('title', edits.title, familyCardLimits.title);
  if (!title.ok) return title;
  const meaning = requiredText('meaning', edits.meaning, familyCardLimits.meaning);
  if (!meaning.ok) return meaning;
  const steps = checkSteps(edits.steps);
  if (!steps.ok) return steps;
  return ok({ title: title.value, meaning: meaning.value, steps: steps.value });
}

export function checkFamilyCardContent(
  edits: FamilyCardEdits,
): Result<FamilyCardContent, ValidationError> {
  const text = checkFamilyCardText(edits);
  if (!text.ok) return text;
  if (!isWholeNumberIn(edits.minutes, familyCardLimits.minutes)) {
    return outOfRange('minutes', familyCardLimits.minutes);
  }
  return ok({ ...text.value, minutes: edits.minutes });
}

const sameText = (a: FamilyCardText, b: FamilyCardText): boolean =>
  a.title === b.title &&
  a.meaning === b.meaning &&
  a.steps.length === b.steps.length &&
  a.steps.every((step, index) => step === b.steps[index]);

const textOf = (card: FamilyCardText): FamilyCardText => ({
  title: card.title,
  meaning: card.meaning,
  steps: card.steps,
});

/** A new card from the AI's checked draft: hidden from families until the teacher shares it. */
export const newFamilyCard = (
  facts: FamilyCardFacts,
  content: FamilyCardContent,
  now: Date,
): FamilyCard => ({ ...facts, ...content, translations: null, sharedAt: null, updatedAt: now });

/** A fresh AI draft replaces the card's words and hides it again until the teacher shares it. */
export const redraftFamilyCard = (
  card: FamilyCard,
  content: FamilyCardContent,
  language: Language,
  now: Date,
): FamilyCard => ({
  ...card,
  ...content,
  language,
  translations: null,
  sharedAt: null,
  updatedAt: now,
});

/** The teacher's changes; new words drop the translations of the old ones. */
export function editFamilyCard(
  card: FamilyCard,
  edits: FamilyCardEdits,
  now: Date,
): Result<FamilyCard, ValidationError> {
  const content = checkFamilyCardContent(edits);
  if (!content.ok) return content;
  const keep = card.translations !== null && sameText(card.translations.source, content.value);
  return ok({
    ...card,
    ...content.value,
    translations: keep ? card.translations : null,
    updatedAt: now,
  });
}

/** Starts translating the card's current words; earlier drafts are replaced. */
export function startCardTranslations(
  card: FamilyCard,
  languages: readonly Language[],
): Result<FamilyCard, ValidationError> {
  const others = languages.filter((language) => language !== card.language);
  if (others.length === 0) return invalid('languages', 'required');
  return ok({
    ...card,
    translations: { status: 'running', languages: others, source: textOf(card), items: [] },
  });
}

const isRunningFor = (card: FamilyCard, source: FamilyCardText): boolean =>
  card.translations?.status === 'running' && sameText(card.translations.source, source);

/** Keeps the drafts, unless the card's words have changed since they were asked for. */
export function finishCardTranslations(
  card: FamilyCard,
  source: FamilyCardText,
  items: readonly FamilyCardTranslation[],
): FamilyCard {
  if (card.translations === null || !isRunningFor(card, source)) return card;
  return { ...card, translations: { ...card.translations, status: 'ready', items } };
}

export function failCardTranslations(card: FamilyCard, source: FamilyCardText): FamilyCard {
  if (card.translations === null || !isRunningFor(card, source)) return card;
  return { ...card, translations: { ...card.translations, status: 'failed' } };
}

/** The teacher's changes to the drafts; each must be a draft there is, checked like the card. */
export function editCardTranslations(
  card: FamilyCard,
  edits: readonly (FamilyCardTextEdits & { readonly language: Language })[],
): Result<FamilyCard, ValidationError> {
  const translations = card.translations;
  if (translations?.status !== 'ready') return invalid('translations', 'not_allowed');
  const items = [...translations.items];
  for (const edit of edits) {
    const index = items.findIndex((item) => item.language === edit.language);
    if (index === -1) return invalid('language', 'not_allowed');
    const checked = checkFamilyCardText(edit);
    if (!checked.ok) return checked;
    items[index] = { language: edit.language, ...checked.value };
  }
  return ok({ ...card, translations: { ...translations, items } });
}

/** Shows the card to the class's families; not while its translations are being drafted. */
export function shareFamilyCard(card: FamilyCard, now: Date): Result<FamilyCard, ValidationError> {
  if (card.translations?.status === 'running') return invalid('translations', 'not_allowed');
  return ok({ ...card, sharedAt: now, updatedAt: now });
}

export const stopSharingFamilyCard = (card: FamilyCard, now: Date): FamilyCard => ({
  ...card,
  sharedAt: null,
  updatedAt: now,
});

/** The card as a family reading `language` sees it. */
export interface FamilyCardView extends FamilyCardContent {
  readonly language: Language;
  /** Whether these words are the AI's translation the teacher checked. */
  readonly translated: boolean;
}

/** The checked translation in the family's language, or else the teacher's own words. */
export function familyCardIn(card: FamilyCard, language: Language): FamilyCardView {
  const translation =
    language === card.language || card.translations?.status !== 'ready'
      ? undefined
      : card.translations.items.find((item) => item.language === language);
  return translation === undefined
    ? { ...textOf(card), minutes: card.minutes, language: card.language, translated: false }
    : { ...textOf(translation), minutes: card.minutes, language, translated: true };
}
