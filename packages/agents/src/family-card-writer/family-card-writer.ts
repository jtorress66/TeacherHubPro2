import {
  err,
  familyCardLimits,
  isWholeNumberIn,
  ok,
  type FamilyCardContent,
  type Result,
} from '@thp/domain';
import type {
  DraftError,
  FamilyCardRequest,
  FamilyCardWriter as FamilyCardWriterPort,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';

const maxTokens = 1500;
const { steps: stepRange, minutes: minuteRange } = familyCardLimits;

export const familyCardSystemPrompt = `You explain what children learn at school to their families, and suggest a short activity to try at home.
You write one card for one standard of a class. The teacher reads it as a draft, may change it, and decides whether families see it.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write for parents and caregivers, not teachers: warm, plain everyday words, short sentences, no school jargon and no standard codes in the text.
3. Explain the skill of the standard you are given, and only that standard. Never invent or change a standard code.
4. You are told nothing about any student, and the card is the same for every family in the class: never mention a child's name, score, grade, level or group, never compare children, and never call a skill weak or behind.
5. The home activity uses things most homes have (food, coins, paper, toys, a walk, a conversation), costs nothing, needs no screen, and is safe for a child with an adult nearby.
6. Never use placeholders such as [name] or {child}; say "your child" in the language of the card, never in English in another language.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `Reply with JSON in this shape:
{
  "standard": string,
  "title": string,
  "meaning": string,
  "steps": [ string ],
  "minutes": number
}
- "standard": the standard code, exactly as given.
- "title": the skill in a few plain words, under ${String(familyCardLimits.title)} characters.
- "meaning": what your child is learning and why it matters, in 1 or 2 sentences under ${String(familyCardLimits.meaning)} characters.
- "steps": "Try this at home": ${String(stepRange.min + 1)} to ${String(stepRange.max)} short steps in order, each one sentence under ${String(familyCardLimits.step)} characters.
- "minutes": about how long the activity takes, ${String(minuteRange.min)} to ${String(minuteRange.max)} whole minutes.

`;

type Review<T> = Result<T, string>;

const placeholder = /\[[^\]]*\]|\{[^}]*\}|<[^>]*>/u;
/** The prompt's own English words, copied into a card in another language. */
const englishChild = /\byour child\b/iu;
/** The class's group names, which a family card must never use. */
const groupWords = /\b(re-?teach\w*|targeted support|reinforcement|enrichment|remedial)\b/iu;

function field(value: unknown, name: string, maxLength: number): Review<string> {
  const words = text(value);
  if (words === null) return err(`Give "${name}" as text.`);
  if (words.length > maxLength) return err(`Keep "${name}" under ${String(maxLength)} characters.`);
  return ok(words);
}

function reviewSteps(value: unknown): Review<string[]> {
  if (!Array.isArray(value) || value.length < stepRange.min || value.length > stepRange.max) {
    return err(`Give ${String(stepRange.min)} to ${String(stepRange.max)} "steps".`);
  }
  const steps: string[] = [];
  for (const item of value) {
    const step = field(item, 'steps', familyCardLimits.step);
    if (!step.ok) return err('Give each of the "steps" as one short sentence of text.');
    steps.push(step.value);
  }
  return ok(steps);
}

const wordsOf = (card: FamilyCardContent): string =>
  [card.title, card.meaning, ...card.steps].join('\n');

/** The card in a reply, checked against the request, or what is wrong with it. */
export function reviewFamilyCard(
  reply: LlmResponse,
  request: FamilyCardRequest,
): Review<FamilyCardContent> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep it shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  if (json.standard !== request.standard.code) {
    return err(`Write the card for ${request.standard.code}, and give that code as "standard".`);
  }
  const title = field(json.title, 'title', familyCardLimits.title);
  if (!title.ok) return title;
  const meaning = field(json.meaning, 'meaning', familyCardLimits.meaning);
  if (!meaning.ok) return meaning;
  const steps = reviewSteps(json.steps);
  if (!steps.ok) return steps;
  const minutes = json.minutes;
  if (typeof minutes !== 'number' || !isWholeNumberIn(minutes, minuteRange)) {
    return err(
      `Give "minutes" as ${String(minuteRange.min)} to ${String(minuteRange.max)} whole minutes.`,
    );
  }
  const card = { title: title.value, meaning: meaning.value, steps: steps.value, minutes };
  const words = wordsOf(card);
  if (placeholder.test(words))
    return err('Say "your child", in the language of the card, instead of any placeholder.');
  if (groupWords.test(words)) {
    return err('Never name a class group or level; the card is the same for every family.');
  }
  if (request.language !== 'en' && englishChild.test(words)) {
    return err(`Say "your child" in ${languageNames[request.language]}, not in English.`);
  }
  const evidence = languageEvidence(words);
  if (evidence.hits > 0 && evidence.language !== request.language) {
    return err(`Write every text in ${languageNames[request.language]}.`);
  }
  return ok(card);
}

/** The text the language check reads, for the eval scorecard. */
export const familyCardWords = wordsOf;

/**
 * Drafts a family card for one standard of a class: the skill in plain words and an activity to
 * try at home. It is sent the standard, the class's subject and grade and the language: nothing
 * about any student.
 */
export class FamilyCardWriter implements FamilyCardWriterPort {
  constructor(private readonly llm: LlmClient) {}

  write(request: FamilyCardRequest): Promise<Result<FamilyCardContent, DraftError>> {
    const standard = JSON.stringify({
      standard: request.standard,
      subject: request.subject,
      grade: request.grade,
    });
    return draftWithReview(this.llm, {
      system: familyCardSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe standard: ${standard}`,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewFamilyCard(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
