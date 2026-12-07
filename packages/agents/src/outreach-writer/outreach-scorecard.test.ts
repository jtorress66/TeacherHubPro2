import { describe, expect, it } from 'vitest';
import { chatFacts } from '@thp/domain';
import type { OutreachRequest } from '@thp/ports';
import { scoreOutreach } from './outreach-scorecard.ts';

const request: OutreachRequest = {
  facts: chatFacts(),
  language: 'es',
  firstName: 'Ana',
  organization: 'Colegio San José',
  role: 'principal',
  interest: 'school',
};

const body =
  'Hola, Ana:\n\nGracias por escribirnos sobre el Colegio San José. El plan School cuesta $6 por maestro al mes, con un mínimo de 10 maestros.\n\n¿Le gustaría una llamada corta esta semana?';

describe('scoreOutreach', () => {
  it('scores full marks for a short, personal letter in the lead’s language with real prices', () => {
    expect(scoreOutreach(request, { subject: 'Para el Colegio San José', body })).toEqual({
      structure: 1,
      language: 1,
      grounded: 1,
      brief: 1,
      personal: 1,
    });
  });

  it('marks down nothing usable, an invented price, a long letter and a generic one', () => {
    expect(scoreOutreach(request, null).structure).toBe(0);
    expect(
      scoreOutreach(request, { subject: 'Hola', body: body.replace('$6', '$5') }).grounded,
    ).toBe(0);
    expect(scoreOutreach(request, { subject: 'Hola', body: 'palabra '.repeat(200) }).brief).toBe(0);
    expect(
      scoreOutreach(request, {
        subject: 'Hola',
        body: body.replace('Colegio San José', 'su escuela'),
      }).personal,
    ).toBe(0);
  });
});
