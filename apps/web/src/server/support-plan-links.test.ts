import { describe, expect, it } from 'vitest';
import { describeStandard, maxInstructionsLength } from '@thp/domain';
import { aSupportPlan } from '@thp/testing';
import { assistantStart } from './reteach-prefill.ts';
import { gameStart, materialHref as hrefFor } from './support-plan-links.ts';

const plan = aSupportPlan();
const cls = { subject: 'Matemáticas', grade: '4' };
const materialHref = (
  locale: Parameters<typeof hrefFor>[0],
  of: Parameters<typeof hrefFor>[1],
  forClass: Parameters<typeof hrefFor>[2],
  material: Parameters<typeof hrefFor>[3],
) => hrefFor(locale, of, forClass, material, describeStandard(of.standard));
const query = (href: string) => Object.fromEntries(new URL(href, 'https://x.test').searchParams);

describe('materialHref', () => {
  it('opens the assistant for a worksheet, filled in with the standard and the plan’s goal', () => {
    const href = materialHref('es', plan, cls, 'worksheet');
    const values = query(href);

    expect(href.startsWith('/es/app/assistant?')).toBe(true);
    expect(values).toMatchObject({
      type: 'worksheet',
      subject: 'math',
      grade: '4',
      language: 'es',
    });
    expect(values.topic).toContain(plan.standard);
    expect(values.instructions).toContain(plan.goal);
    // The assistant takes every value the link carries.
    expect(assistantStart(values)).toMatchObject({ type: 'worksheet', topic: values.topic });
  });

  it('opens the assistant for a 5-question quiz built on the plan’s follow-up check', () => {
    const values = query(materialHref('en', plan, { subject: null, grade: null }, 'quiz'));

    expect(values).toMatchObject({ type: 'quiz', questionCount: '5', language: 'en' });
    expect(values.instructions).toContain(plan.check);
    expect(values.subject).toBeUndefined();
  });

  it('opens the game maker with the standard as its topic', () => {
    const href = materialHref('en', plan, cls, 'game');

    expect(href.startsWith('/en/app/games?')).toBe(true);
    expect(href.endsWith('#ai-game')).toBe(true);
    expect(gameStart(query(href.replace('#ai-game', '')))).toEqual({
      topic: expect.stringContaining(plan.standard) as string,
      subject: 'math',
      grade: '4',
    });
  });

  it('keeps a long goal within what the assistant accepts', () => {
    const long = aSupportPlan({}, { goal: 'x'.repeat(200), strategy: 'y'.repeat(1000) });
    const values = query(materialHref('en', long, cls, 'worksheet'));
    expect(values.instructions?.length).toBeLessThanOrEqual(maxInstructionsLength);
  });
});

describe('gameStart', () => {
  it('opens on the high school course of a state’s code', () => {
    const algebra = { ...plan, standard: 'TEKS.Math.Algebra1.2.A' };
    for (const material of ['game', 'quiz'] as const) {
      const href = materialHref('en', algebra, cls, material);
      expect(href).toContain('standardsCourse=Algebra1');
    }
    expect(gameStart({ standardsCourse: 'Algebra1' })).toEqual({ standardsCourse: 'Algebra1' });
    expect(gameStart({ standardsCourse: 'Cooking' })).toEqual({});
  });

  it('keeps only valid values, and nothing at all when none came', () => {
    expect(gameStart({ topic: 'Fractions', subject: 'cooking', grade: '99' })).toEqual({
      topic: 'Fractions',
    });
    expect(gameStart({})).toEqual({});
    expect(gameStart({ topic: ['a', 'b'] })).toEqual({});
  });
});
