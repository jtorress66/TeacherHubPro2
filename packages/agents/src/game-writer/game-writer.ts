import {
  err,
  officialStandards,
  ok,
  validateContent,
  type GameContent,
  type GameRequest,
  type Guided,
  type Result,
} from '@thp/domain';
import type { DraftError, GameWriter as GameWriterPort, LlmClient, LlmResponse } from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, texts } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';
import { ruleBroken } from '../drafting/rule-broken.ts';
import { subjectNames } from '../drafting/subject-names.ts';
import { codeLines, codesFor, givenCodes, listName } from '../drafting/standards.ts';
import { supportGuidance } from '../drafting/supports.ts';
import { gameFormats, wordingFor } from './game-formats.ts';

const maxTokens = 6000;

export const gameWriterSystemPrompt = `You write content for educational games played by school children.
The teacher reviews and edits everything before students see it.
Rules:
- Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
- Every item is factually correct, age-appropriate and about the topic. Never invent facts.
- Each item is complete and specific: never write placeholders such as "TODO", "Option A" or "lorem ipsum".
- Items are all different from each other.
- Never mention real people's private details or any student.`;

/** The standard to align with, in its official words (only real codes reach here). */
function standardLine(request: Guided<GameRequest>): string[] {
  const { standard: code, book = officialStandards } = request;
  const standard = code === null ? null : book.find(code);
  return standard === null
    ? []
    : [
        `Align every item with the ${book.lists[standard.list]?.name ?? ''} standard ${standard.code}: ${standard.description}`,
      ];
}

/** The most standards the AI tags a game's items with. */
const maxTags = 2;

/** The codes the items may be tagged from; the same for every request for the subject and grade. */
function standardsPrefix(request: Guided<GameRequest>): string {
  const standards = codesFor(request);
  return standards.length === 0 || request.kind === 'steps'
    ? ''
    : `${listName(request)} codes for this subject and grade:\n${codeLines(standards)}\n\n`;
}

const tagLine = `Beside "items", add "standards": [the 1 or ${String(maxTags)} codes from the list above that most items practise, copied exactly; [] when none fits].`;

function prompt(request: Guided<GameRequest>): { prompt: string; stablePrefix?: string } {
  const format = gameFormats[request.kind];
  const stablePrefix = standardsPrefix(request);
  const lines = [
    `Write ${String(request.count)} ${format.ask}.`,
    `Subject: ${subjectNames[request.subject]}. Grade: ${request.grade}. Topic: ${request.topic}.`,
    `Difficulty: ${request.difficulty}.`,
    ...standardLine(request),
    `Use ${wordingFor(request.grade)}.`,
    `Write everything in ${languageNames[request.language]}.`,
    ...(request.avoid.length > 0 ? [`Do not repeat these items: ${request.avoid.join('; ')}`] : []),
    ...[supportGuidance(request.supports)].filter((text) => text !== null),
    `Reply with JSON in this shape:\n${format.shape}`,
    ...(stablePrefix === '' ? [] : [tagLine]),
  ].join('\n\n');
  return stablePrefix === ''
    ? { prompt: lines }
    : { prompt: `${stablePrefix}${lines}`, stablePrefix };
}

/** Each item with the codes the reply chose, when it chose any of those it was given. */
function tagged(content: GameContent, codes: readonly string[]): GameContent {
  if (content.kind === 'steps' || codes.length === 0) return content;
  const items = content.items.map((item) => ({ ...item, standards: codes }));
  return { ...content, items } as unknown as GameContent;
}

/** The game content, or what is wrong with it in plain words. */
export function reviewGame(
  request: Guided<GameRequest>,
  reply: LlmResponse,
): Result<GameContent, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep items shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const read = gameFormats[request.kind].read(json.items);
  if (read.items.length < request.count) {
    return err(`Write ${String(request.count)} items; there were ${String(read.items.length)}.`);
  }
  const content = validateContent({
    ...read,
    items: read.items.slice(0, request.count),
  } as GameContent);
  if (!content.ok) return err(ruleBroken(content.error));
  const codes = givenCodes(request, texts(json.standards)).slice(0, maxTags);
  return ok(tagged(content.value, codes));
}

/**
 * Writes the content of a game (questions, pairs, steps, …) for the teacher to review. It is
 * sent the topic, subject, grade and language only: never a class or student.
 */
export class GameWriter implements GameWriterPort {
  constructor(private readonly llm: LlmClient) {}

  write(request: Guided<GameRequest>): Promise<Result<GameContent, DraftError>> {
    return draftWithReview(this.llm, {
      system: gameWriterSystemPrompt,
      ...prompt(request),
      maxTokens,
      review: (reply) => reviewGame(request, reply),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
