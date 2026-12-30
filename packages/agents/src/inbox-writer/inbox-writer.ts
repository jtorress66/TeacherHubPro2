import {
  err,
  languages,
  ok,
  replySubject,
  type ChatFacts,
  type InboxDraft,
  type Language,
  type Result,
} from '@thp/domain';
import type {
  DraftError,
  InboxReplyRequest,
  InboxReplyWriter,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, text } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';
import { priceProblem } from '../drafting/prices.ts';
import { productIs, productVoice } from '../drafting/product.ts';

// The inbox's writer: drafts the founder's reply to an email from a lead or a customer. The
// founder reads, edits and sends every draft; nothing is sent on its own.

const maxTokens = 1500;
/** Longer drafts are not "brief"; the founder can always write more. */
export const maxInboxDraftLength = 3000;

export const inboxSystemPrompt = `You draft email replies for Juan H. Torres, the founder and CEO of TeacherHubPro, ${productIs}. Juan reads, edits and sends every draft himself, so write as Juan, in the first person. ${productVoice}
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Write the reply in the language the email is written in, and set "language" to that language's code.
3. Use only the facts you are given. Never invent features, prices, discounts, dates, deadlines or promises. When the email asks something the facts do not answer, say you will look into it and follow up.
4. State prices only as they appear in the facts, always with the $ sign (for example $6). A total is fine when it is a listed price times the number of teachers they gave, per month or per year.
5. Be warm, brief and helpful: greet the person by first name, answer their questions first, then suggest one next step when it fits (the free trial, the 5-minute demo, the Pricing page, or a call for schools and districts).
6. Plain text. Separate paragraphs with a blank line. No markdown.
7. Do not sign the email or end with a name: Juan's signature is added below the reply.
8. Never ask for information about students, and never name a student.
9. If the email is not about TeacherHubPro or teaching, write a short, polite reply.`;

const shape = `Reply with JSON in this shape:
{ "language": "en" | "es" | "fr" | "pt" | "de" | "it" | "zh", "subject": string, "body": string }

`;

/** The facts and the shape: the same for every email, so they go first and are cached. */
const stablePrefixOf = (facts: ChatFacts) =>
  `TeacherHubPro facts (the only facts you may state):\n${JSON.stringify(facts)}\n\nPlan names: Individual monthly, Individual yearly, School, District. The free trial lasts the trialDays and needs no payment card.\n\n${shape}`;

const senderLine: Record<InboxReplyRequest['sender'], string> = {
  lead: 'a lead: someone who left their email on the website or started a free trial',
  customer: 'a customer: someone with a TeacherHubPro account',
};

/** The usable draft, or what is wrong with the reply in plain words. */
export function reviewInboxReply(
  reply: LlmResponse,
  request: InboxReplyRequest,
): Result<InboxDraft, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; write less.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const language = text(json.language);
  if (language === null || !(languages as readonly string[]).includes(language)) {
    return err(`"language" must be one of ${languages.join(', ')}.`);
  }
  const body = text(json.body)?.trim() ?? '';
  if (body === '') return err('The body was empty.');
  if (body.length > maxInboxDraftLength) return err('The reply is too long; keep it brief.');
  if (/Juan H\.? Torres/u.test(body)) return err('Do not sign the reply; the signature is added.');
  const prices = priceProblem(`${text(json.subject) ?? ''} ${body}`, request.facts);
  if (prices !== null) return err(prices);
  const asked = languageEvidence(`${request.subject}\n${request.body}`);
  const written = languageEvidence(body);
  const emailLanguage: Language | null =
    asked.hits >= 2 || asked.language === 'zh' ? asked.language : null;
  // The model's own label must match; and the text must not plainly be English when the email is
  // not (the likely slip). Close languages share many short words, so no finer check.
  const answeredInEnglish =
    emailLanguage !== 'en' && written.language === 'en' && written.hits >= 3;
  if (emailLanguage !== null && (language !== emailLanguage || answeredInEnglish)) {
    return err(`Write the reply in ${languageNames[emailLanguage]}, the language of the email.`);
  }
  const subject = text(json.subject)?.trim() ?? '';
  return ok({
    language: language as Language,
    subject: subject === '' ? replySubject(request.subject) : subject.slice(0, 200),
    body,
  });
}

/**
 * Drafts the founder's reply to one email. It is told the product facts, whether the sender is a
 * lead or a customer, their first name and their email's subject and text; never their address.
 */
export class InboxReplyAgent implements InboxReplyWriter {
  constructor(private readonly llm: LlmClient) {}

  draft(request: InboxReplyRequest): Promise<Result<InboxDraft, DraftError>> {
    const stablePrefix = stablePrefixOf(request.facts);
    const prompt = [
      stablePrefix.trimEnd(),
      `The email is from ${senderLine[request.sender]}.\nFirst name: ${request.firstName === '' ? '(unknown)' : request.firstName}`,
      `Subject: ${request.subject}\n\nTheir email:\n${request.body}`,
    ].join('\n\n');
    return draftWithReview(this.llm, {
      system: inboxSystemPrompt,
      prompt,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewInboxReply(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
