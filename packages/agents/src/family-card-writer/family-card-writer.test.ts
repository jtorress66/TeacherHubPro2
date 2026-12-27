import { describe, expect, it } from 'vitest';
import { familyCardLimits } from '@thp/domain';
import type { FamilyCardRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import {
  FamilyCardWriter,
  familyCardSystemPrompt,
  reviewFamilyCard,
} from './family-card-writer.ts';

const request: FamilyCardRequest = {
  standard: {
    code: 'CCSS.Math.Content.4.NF.A.2',
    description: 'Compare two fractions with different numerators and different denominators.',
  },
  subject: 'Math',
  grade: '4',
  language: 'en',
};

const card = {
  standard: 'CCSS.Math.Content.4.NF.A.2',
  title: 'Comparing fractions',
  meaning:
    'Your child is learning to tell which of two fractions is bigger, even when the pieces are different sizes.',
  steps: [
    'Cut one sandwich into 4 pieces and another into 8.',
    'Ask: would you rather eat 3/4 or 3/8? Why?',
    'Try it again with a pizza or a chocolate bar.',
  ],
  minutes: 10,
};

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end', req = request) => {
  const reviewed = reviewFamilyCard(reply(value, stopReason), req);
  return reviewed.ok ? null : reviewed.error;
};

describe('FamilyCardWriter', () => {
  it('sends only the standard, the subject, the grade and the language, and returns the card', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(card));

    const draft = unwrap(await new FamilyCardWriter(llm).write(request));

    expect(draft).toEqual({
      title: card.title,
      meaning: card.meaning,
      steps: card.steps,
      minutes: 10,
    });
    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(familyCardSystemPrompt);
    expect(prompt).toContain('"code":"CCSS.Math.Content.4.NF.A.2"');
    expect(prompt).toContain('"grade":"4"');
    expect(prompt).toContain('Write in English.');
    expect(message?.stablePrefix).toBeDefined();
    expect(prompt.startsWith(message?.stablePrefix ?? '')).toBe(true);
    expect(message?.stablePrefix).not.toContain('CCSS');
  });

  it('asks again with the problem when a reply cannot be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ ...card, steps: [] }))
      .replyWith(JSON.stringify(card));

    unwrap(await new FamilyCardWriter(llm).write(request));

    expect(llm.requests).toHaveLength(2);
    expect(JSON.stringify(llm.requests[1]?.messages)).toContain('steps');
  });
});

describe('reviewFamilyCard', () => {
  it('accepts a complete card in the teacher’s language', () => {
    expect(problemOf(card)).toBeNull();
  });

  it.each([
    ['a cut-off reply', 'x', 'max_tokens', /cut off/u],
    ['text that is not JSON', 'Here is the card', 'end', /JSON/u],
    [
      'another standard',
      { ...card, standard: '4.NF.A.1' },
      'end',
      /CCSS\.Math\.Content\.4\.NF\.A\.2/u,
    ],
    ['a missing title', { ...card, title: '' }, 'end', /title/u],
    ['a long title', { ...card, title: 'x'.repeat(familyCardLimits.title + 1) }, 'end', /title/u],
    [
      'a long meaning',
      { ...card, meaning: 'x'.repeat(familyCardLimits.meaning + 1) },
      'end',
      /meaning/u,
    ],
    ['no steps', { ...card, steps: [] }, 'end', /steps/u],
    ['too many steps', { ...card, steps: ['a', 'b', 'c', 'd', 'e', 'f'] }, 'end', /steps/u],
    ['a step that is not text', { ...card, steps: ['a', 3] }, 'end', /steps/u],
    ['too many minutes', { ...card, minutes: 45 }, 'end', /minutes/u],
    ['a placeholder', { ...card, steps: ['Ask [child name] to cut it.'] }, 'end', /placeholder/u],
    ['a group name', { ...card, meaning: 'Your child is in the reteach group.' }, 'end', /group/u],
  ] as const)('refuses %s', (_name, value, stop, problem) => {
    expect(problemOf(value, stop)).toMatch(problem);
  });

  it('refuses a card in another language than the teacher’s', () => {
    expect(problemOf(card, 'end', { ...request, language: 'es' })).toMatch(/Spanish/u);
  });

  it('refuses the English words "your child" in a card written in another language', () => {
    const italian = {
      ...card,
      title: 'Confrontare le frazioni',
      meaning: 'Your child impara a capire quale di due frazioni è più grande, e perché.',
      steps: ['Tagliate un panino in 4 pezzi e un altro in 8.', 'Chiedete: qual è il più grande?'],
    };
    const inItalian = { ...request, language: 'it' as const };
    expect(problemOf(italian, 'end', inItalian)).toMatch(/Italian/u);
    const fixed = { ...italian, meaning: italian.meaning.replace('Your child', 'Vostro figlio') };
    expect(problemOf(fixed, 'end', inItalian)).toBeNull();
  });

  it('asks for "your child" in the card’s own language', () => {
    expect(familyCardSystemPrompt).toContain('in the language of the card');
  });
});
