import type { ChatFacts } from '@thp/domain';

// Prices in AI drafts that go to a person (inbox replies, outreach letters): only catalog prices
// or a catalog price times a number of teachers, always written with the $ sign.

const number = String.raw`\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{1,2})?`;
const dollarsBefore = new RegExp(String.raw`(?:US)?\$\s?(${number})`, 'gu');
const dollarsAfter = new RegExp(
  String.raw`(${number})\s?(?:\$|US\$|USD|dollars?|dólares|Dollar|dollari|dólares|美元)`,
  'giu',
);

const valueOf = (written: string): number => {
  // "1,080", "1.080" and "1 080" are thousands; "9.99" and "9,99" are cents.
  const cents = /[.,](\d{1,2})$/u.exec(written);
  const whole = (cents === null ? written : written.slice(0, cents.index)).replace(/[,.\s]/gu, '');
  return Number(`${whole}.${cents?.[1] ?? '0'}`);
};

/** Every dollar amount in the text, with the $ before it ("$90") or after it ("90 $"). */
export function amountsIn(said: string): { readonly text: string; readonly value: number }[] {
  return [...said.matchAll(dollarsBefore), ...said.matchAll(dollarsAfter)].map((match) => ({
    text: match[0].trim(),
    value: valueOf(match[1] ?? ''),
  }));
}

/**
 * A catalog price, or one times a number of teachers or accounts (up to a large district), for a
 * month or a year: "$90 a month" for 15 teachers at $6 is a fact, "$95" is not.
 */
export function isCatalogTotal(value: number, facts: ChatFacts): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.005;
  return facts.plans.some((plan) =>
    [plan.price, plan.per === 'month' ? plan.price * 12 : plan.price].some((each) => {
      const count = Math.round(value / each);
      return count >= 1 && count <= 100_000 && near(count * each, value);
    }),
  );
}

const pricedUnit =
  'per|a|an|each|for the|al|por|el|par|pro|im|all|ao|por|para el|para o|en|pour|il|l|每';
const unitWords =
  'teachers?|months?|years?|maestros?|docentes?|mes|meses|año|años|enseignants?|mois|an|ans|année|professor(?:es)?|mês|meses|ano|anos|Lehrkr(?:aft|äfte)|Monat|Jahr|insegnanti?|mese|mesi|anno|anni|位老师|月|年';
const barePattern = new RegExp(
  String.raw`(?<![$\d.,])(${number})(?!\s?(?:\$|US\$|USD|dollars?|dólares|Dollar|dollari|美元))\s+(?:(?:${pricedUnit})\s+)?(?:${unitWords})(?!\p{L})`,
  'giu',
);
/** "Costs 6 per teacher": the words a price is said with, after a number with no $ sign. */
const pricedWords =
  /\b(cost|costs|cuesta|cuestan|coûte|coûtent|custa|custam|kostet|kosten|costa|costano|price|precio|prix|preço|Preis|prezzo|plan|total)\b|费用|价格/iu;

/**
 * Numbers that look like prices written without the $ sign: in a sentence about a cost, a number
 * followed by "per teacher", "al mes", "a year"…; a count of teachers ("15 teachers") is not one
 * when the sentence names no cost.
 */
export function barePrices(said: string): string[] {
  return said
    .split(/(?<=[.!?。])\s+|\n+/u)
    .filter((sentence) => pricedWords.test(sentence))
    .flatMap((sentence) =>
      [...sentence.matchAll(barePattern)]
        .filter(
          (match) =>
            !/^\s*\d+\s+(teachers?|maestros?|docentes?|enseignants?|professores?|Lehrkräfte|insegnanti|位老师)/iu.test(
              match[0],
            ),
        )
        .map((match) => match[0].trim()),
    );
}

/**
 * What is wrong with the prices in a draft, in plain words for the model, or null when they are
 * all catalog prices or totals, each with its $ sign.
 */
export function priceProblem(said: string, facts: ChatFacts): string | null {
  const bare = barePrices(said);
  if (bare.length > 0) return `Write every price with its $ sign (${bare.join(', ')}).`;
  const invented = amountsIn(said).filter((amount) => !isCatalogTotal(amount.value, facts));
  if (invented.length > 0) {
    return `These prices are not in the facts: ${invented.map((a) => a.text).join(', ')}. State only the listed prices, or a listed price times a number of teachers.`;
  }
  return null;
}
