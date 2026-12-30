import { err, ok, type ChatFacts, type Result } from '@thp/domain';
import type {
  DraftError,
  LlmClient,
  LlmResponse,
  OutreachDraft,
  OutreachRequest,
  OutreachWriter,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';
import { priceProblem } from '../drafting/prices.ts';
import { productIs, productVoice } from '../drafting/product.ts';

// The sales writer: an outreach letter from the founder to a school, district or teacher who
// reached out on the website. It drafts; the founder edits and sends it.

const maxTokens = 1500;
export const maxOutreachLength = 2500;

export const outreachSystemPrompt = `You draft outreach letters for Juan H. Torres, the founder and CEO of TeacherHubPro, ${productIs}. Juan reads, edits and sends every letter himself, so write as Juan, in the first person, to someone who reached out on the website and has not been answered yet. ${productVoice}
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write in the language you are told to.
3. Use only the facts you are given. Never invent features, prices, discounts, dates, deadlines, results, customers or promises.
4. State prices only as they appear in the facts, always with the $ sign. For a school or district, name its plan's price and minimum.
5. Warm, brief and specific: greet the person by first name, thank them for reaching out, connect what they asked about to one or two features that fit their role, and end with one clear next step (a short call, the 5-minute demo, or the free trial).
6. At most 150 words. Plain text. Separate paragraphs with a blank line. No markdown.
7. Do not sign the letter or end with a name: Juan's signature is added below it.
8. Never ask for or mention information about students.`;

const shape = `Reply with JSON in this shape:
{ "subject": string, "body": string }

`;

const stablePrefixOf = (facts: ChatFacts) =>
  `TeacherHubPro facts (the only facts you may state):\n${JSON.stringify(facts)}\n\nPlan names: Individual monthly, Individual yearly, School, District. The free trial lasts the trialDays and needs no payment card.\n\n${shape}`;

/** The usable letter, or what is wrong with the reply in plain words. */
export function reviewOutreach(
  reply: LlmResponse,
  request: OutreachRequest,
): Result<OutreachDraft, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; write less.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const subject = text(json.subject)?.trim() ?? '';
  const body = text(json.body)?.trim() ?? '';
  if (subject === '' || body === '') return err('Give a subject and a body.');
  if (body.length > maxOutreachLength) return err('The letter is too long; at most 150 words.');
  if (/Juan H\.? Torres/u.test(body)) return err('Do not sign the letter; the signature is added.');
  const prices = priceProblem(`${subject} ${body}`, request.facts);
  if (prices !== null) return err(prices);
  const written = languageEvidence(body);
  if (written.hits >= 3 && written.language !== request.language && written.language === 'en') {
    return err(`Write the letter in ${languageNames[request.language]}.`);
  }
  return ok({ subject: subject.slice(0, 200), body });
}

/**
 * Drafts the founder's letter to one lead. It is told the product facts and the lead's first
 * name, organization, role and interest; never their address, phone or message.
 */
export class OutreachAgent implements OutreachWriter {
  constructor(private readonly llm: LlmClient) {}

  draft(request: OutreachRequest): Promise<Result<OutreachDraft, DraftError>> {
    const stablePrefix = stablePrefixOf(request.facts);
    const prompt = [
      stablePrefix.trimEnd(),
      `Write in ${languageNames[request.language]}.`,
      [
        `First name: ${request.firstName === '' ? '(unknown)' : request.firstName}`,
        `Organization: ${request.organization ?? '(not given)'}`,
        `Role: ${request.role}`,
        `Asked about: ${request.interest}`,
      ].join('\n'),
    ].join('\n\n');
    return draftWithReview(this.llm, {
      system: outreachSystemPrompt,
      prompt,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewOutreach(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
