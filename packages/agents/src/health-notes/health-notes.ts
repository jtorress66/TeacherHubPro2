import {
  err,
  maxHealthNoteLength,
  maxHealthNotes,
  netIncomeCents,
  ok,
  type Result,
} from '@thp/domain';
import type {
  DraftError,
  HealthNotesWriter,
  LlmClient,
  LlmResponse,
  WeeklyHealthReport,
} from '@thp/ports';
import { inventedNumbers } from '../brief-writer/brief-writer.ts';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { parseJsonObject, texts } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';
import { productIs } from '../drafting/product.ts';

// Monday's email: 2 or 3 short notes on last week's money and sign-ups, for the founder. The
// model sees totals only (dollars, counts by channel); never a person, a school or a student.

const maxTokens = 600;
const minNotes = 2;

export const healthNotesSystemPrompt = `You write the notes at the end of TeacherHubPro's weekly business email to its founder. TeacherHubPro is ${productIs}.
They read the numbers and decide; you only point out what is worth noticing.
Rules:
1. Reply with one JSON object only: { "notes": string[] }. No text before or after it.
2. Write 2 or 3 notes, most useful first, each one or two plain sentences.
3. Notice what matters for a small business: money in against costs, which channel brought sign-ups and paying customers, the biggest cost, and change from the week before when it is given.
4. Use only the numbers you are given, written the same way (dollars with cents). Never invent figures, percentages, trends, causes or events. A null number is not known: say it is not connected instead of guessing. A quiet week is fine: say so.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `The data: dollar amounts are US dollars as text with cents ("9.00"); null means not known.
"customersPaid", "stripeFees", "refunds", "youKeep", "claudeBill" (the AI), "bunnyBill" (video hosting), "fixedCosts" (the founder's fixed monthly bills, a week's share) and "leftOver" are last week's.
"allCostsKnown" is false when a bill was not connected, so "leftOver" leaves it out.
"weekBefore" has the same numbers for the week before, or is null.
"monthlyRecurringIncome" is what paying subscriptions bring each month; "payingSubscriptions" counts them.
"signupsLastWeek" counts last week's sign-ups by how they first found the website ("unknown" when not known); "payingCustomersByChannel" counts today's paying customers the same way.
Each note is under ${String(maxHealthNoteLength)} characters.

`;

const dollars = (cents: number | null | undefined): string | null =>
  cents === null || cents === undefined ? null : (cents / 100).toFixed(2);

/** The report as the model reads it: dollars as text, channels by name. */
export function healthNotesData(report: WeeklyHealthReport) {
  const { numbers } = report;
  const channels = (list: WeeklyHealthReport['signups']) =>
    list.map((c) => ({ channel: c.channel ?? 'unknown', count: c.count }));
  return {
    week: report.week,
    customersPaid: dollars(numbers?.income?.grossCents),
    stripeFees: dollars(numbers?.income?.feeCents),
    refunds: dollars(numbers?.income?.refundCents),
    youKeep: dollars(numbers?.income ? netIncomeCents(numbers.income) : null),
    claudeBill: dollars(numbers?.claudeCents),
    bunnyBill: dollars(numbers?.bunnyCents),
    fixedCosts: dollars(report.fixedWeeklyCents),
    leftOver: dollars(report.leftOverCents),
    allCostsKnown: report.complete,
    weekBefore:
      report.weekBefore === null
        ? null
        : {
            youKeep: dollars(
              report.weekBefore.numbers.income
                ? netIncomeCents(report.weekBefore.numbers.income)
                : null,
            ),
            claudeBill: dollars(report.weekBefore.numbers.claudeCents),
            bunnyBill: dollars(report.weekBefore.numbers.bunnyCents),
            leftOver: dollars(report.weekBefore.leftOverCents),
          },
    monthlyRecurringIncome: dollars(report.monthlyRecurringCents),
    payingSubscriptions: report.payingSubscriptions,
    signupsLastWeek: channels(report.signups),
    payingCustomersByChannel: channels(report.customers),
  };
}

/** The notes in a reply, or what is wrong with them in plain words. */
function reviewNotes(reply: LlmResponse, data: unknown): Result<readonly string[], string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; write less.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const notes = texts(json.notes)
    .map((note) => note.trim())
    .filter((note) => note !== '');
  if (notes.length < minNotes || notes.length > maxHealthNotes) {
    return err(`Write ${String(minNotes)} or ${String(maxHealthNotes)} notes.`);
  }
  if (notes.some((note) => note.length > maxHealthNoteLength)) {
    return err(`Keep each note under ${String(maxHealthNoteLength)} characters.`);
  }
  const invented = inventedNumbers(notes, data);
  if (invented.length > 0) {
    return err(
      `These numbers are not in the data: ${invented.join(', ')}. Use only the numbers given.`,
    );
  }
  return ok(notes);
}

export class HealthNotesAgent implements HealthNotesWriter {
  constructor(private readonly llm: LlmClient) {}

  write(
    request: Parameters<HealthNotesWriter['write']>[0],
  ): Promise<Result<readonly string[], DraftError>> {
    const data = healthNotesData(request.report);
    return draftWithReview(this.llm, {
      system: healthNotesSystemPrompt,
      prompt: `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe numbers:\n${JSON.stringify(data)}`,
      stablePrefix,
      maxTokens,
      review: (reply) => reviewNotes(reply, data),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
