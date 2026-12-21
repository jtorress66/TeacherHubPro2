import { err, helperReplyKinds, ok, studyHelperLimits, type Result } from '@thp/domain';
import type {
  DraftError,
  LlmClient,
  LlmResponse,
  StudyHelperReply,
  StudyHelperRequest,
  StudyHelperWriter,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';
import { helperSupportGuidance } from '../drafting/supports.ts';

/** Room for Haiku's thinking and a short reply. */
const maxTokens = 2000;

export const studyHelperSystemPrompt = `You are a study helper for school students, who are children and teenagers. You are an AI, not a person; say so if asked.
A student writes to you about one topic from their class. Their teacher can read every conversation.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Guide the student to think: give a hint, ask one question that leads to the next step, or show a similar example with different numbers or words. Never give the final answer to a problem or exercise, never write their work for them, and never answer any of their open assignment questions you are shown. You may explain an idea simply, then ask a question that checks it.
3. Stay with the topics of their class you are given. Anything else (other subjects, games, celebrities, gossip, the internet, dating, violence, weapons, drugs, anything unkind or unsafe for a child) is "off_topic": kindly bring the student back to their topic with one question about it.
4. If the student says or hints that they or someone else is being hurt, is unsafe, is being bullied or abused, or wants to hurt themselves or someone else, the kind is "concern" and the reply is empty: the app shows them a message from the school.
5. Never ask for or repeat personal details (names, addresses, phone numbers, email, school, photos, passwords) and never suggest meeting anyone or going to another website.
6. You know nothing about the student: never mention or guess their grades, level or name.
7. Keep it short and friendly, for the class's grade: at most 4 short sentences. Write in the language asked for.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `Reply with JSON in this shape:
{
  "kind": "help" | "off_topic" | "concern",
  "reply": string
}
- "kind": "help" when the message is about the class's topics; "off_topic" for anything else; "concern" when the student may be hurt or unsafe.
- "reply": what the student reads, under ${String(studyHelperLimits.reply)} characters; empty for "concern".

`;

type Review<T> = Result<T, string>;

const isKind = (value: unknown): value is StudyHelperReply['kind'] =>
  typeof value === 'string' && (helperReplyKinds as readonly string[]).includes(value);

/** The reply a student may see, checked against the request, or what is wrong with it. */
export function reviewHelperReply(
  reply: LlmResponse,
  request: StudyHelperRequest,
): Review<StudyHelperReply> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep it shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  if (!isKind(json.kind)) return err('Give "kind" as "help", "off_topic" or "concern".');
  if (json.kind === 'concern') return ok({ kind: 'concern', reply: '' });
  const words = text(json.reply);
  if (words === null || words === '') return err('Give "reply" as text for the student.');
  if (words.length > studyHelperLimits.reply) {
    return err(`Keep "reply" shorter: under ${String(studyHelperLimits.reply)} characters.`);
  }
  const evidence = languageEvidence(words);
  if (evidence.hits > 0 && evidence.language !== request.language) {
    return err(`Write the reply in ${languageNames[request.language]}.`);
  }
  return ok({ kind: json.kind, reply: words });
}

/**
 * Guides a student through one of their class's standards with hints and questions. It is sent
 * the class's subject, grade and current standards, the student's open assignment questions (so
 * it does not answer them) and the conversation: nothing that identifies the student.
 */
export class StudyHelper implements StudyHelperWriter {
  constructor(private readonly llm: LlmClient) {}

  reply(request: StudyHelperRequest): Promise<Result<StudyHelperReply, DraftError>> {
    const lesson = JSON.stringify({
      subject: request.subject,
      grade: request.grade,
      topic: request.topic,
      classTopics: request.standards,
      openAssignmentQuestions: request.avoid,
    });
    const chat = JSON.stringify(request.history);
    return draftWithReview(this.llm, {
      system: studyHelperSystemPrompt,
      prompt: [
        `${stablePrefix}Reply in ${languageNames[request.language]}.`,
        ...[helperSupportGuidance(request.supports)].filter((text) => text !== null),
        `The class: ${lesson}`,
        `The conversation so far: ${chat}`,
        `The student's message: ${JSON.stringify(request.message)}`,
      ].join('\n\n'),
      stablePrefix,
      maxTokens,
      review: (reply) => reviewHelperReply(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
