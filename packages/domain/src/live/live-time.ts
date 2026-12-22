import type { LiveTools } from '../students/student-tools.ts';

/** However long a question is to hear, the class never waits more than this. */
export const longestQuestionSeconds = 240;

const extraTimeShare = 1.5;
/** An unhurried device voice; a Chinese character takes about as long as three letters. */
const lettersPerSecond = 11;
const lettersPerHanCharacter = 3;
const slowerRate = 0.75;
/** To tap Listen and for the voice to start. */
const startSeconds = 2;
const pauseSeconds = 0.5;

/** About how long a device takes to read a question and its answers aloud. */
export function listeningSeconds(parts: readonly string[], slower: boolean): number {
  const rate = lettersPerSecond * (slower ? slowerRate : 1);
  const lengthOf = (text: string) =>
    text.length + (text.match(/\p{Script=Han}/gu)?.length ?? 0) * (lettersPerHanCharacter - 1);
  return parts.reduce(
    (sum, part) => sum + Math.max(1, lengthOf(part) / rate) + pauseSeconds,
    startSeconds,
  );
}

/**
 * The seconds everyone gets for a question: the teacher's, or as long as the player who needs most.
 * Hearing it is added first; extra time is half as long again. One timer for the whole class, so
 * nothing shows who needed it; a question everyone has answered still closes at once.
 */
export function questionTimeFor(
  teacherSeconds: number,
  players: readonly { readonly tools: LiveTools; readonly parts: readonly string[] }[],
): number {
  const needs = players.map(({ tools, parts }) => {
    const heard = tools.readAloud ? listeningSeconds(parts, tools.display.slowerSpeech) : 0;
    return Math.ceil((teacherSeconds + heard) * (tools.extraTime ? extraTimeShare : 1));
  });
  return Math.min(longestQuestionSeconds, Math.max(teacherSeconds, ...needs));
}
