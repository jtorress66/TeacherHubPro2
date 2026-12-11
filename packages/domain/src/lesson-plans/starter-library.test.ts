import { describe, expect, it } from 'vitest';
import { languages } from '../shared/language.ts';
import type { LessonPlanId, SchoolId, UserId } from '../shared/ids.ts';
import { findStandard } from '../standards/common-core.ts';
import { findPrStandard } from '../standards/puerto-rico.ts';
import { createLessonPlan } from './lesson-plan.ts';
import {
  filterStarters,
  findStarter,
  gradeBandOf,
  gradeBands,
  starterBody,
  starterGrades,
  starterSubjects,
  starterTemplates,
  starterText,
} from './starter-templates.ts';

const owner = { schoolId: 'school-1' as SchoolId, teacherId: 'user-1' as UserId };
const overlaps = (a: readonly string[], b: readonly string[]) => a.some((x) => b.includes(x));

describe('the starter template library', () => {
  it('holds the 22 starters teachers approved, from kindergarten to grade 12', () => {
    expect(starterTemplates.map((starter) => starter.id).sort()).toEqual(
      [
        'fractions-intro',
        'reading-comprehension',
        'scientific-method',
        'writing-workshop',
        'multiplication-facts',
        'counting-to-20',
        'short-vowels-cvc',
        'adding-within-100',
        'plants-and-animals',
        'community-helpers',
        'main-idea',
        'area-and-perimeter',
        'ecosystems-food-chains',
        'puerto-rican-legends',
        'my-daily-routine',
        'ratios-and-proportions',
        'argumentative-writing',
        'ancient-civilizations',
        'linear-equations',
        'theme-in-literature',
        'chemical-reactions-lab',
        'how-a-bill-becomes-law',
      ].sort(),
    );
  });

  it('has a unique id for each starter', () => {
    const ids = starterTemplates.map((starter) => starter.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(starterTemplates.map((starter) => [starter.id, starter] as const))(
    '%s is written in all seven languages, Monday to Friday, and opens as a valid plan',
    (_id, starter) => {
      const english = starterText(starter, 'en');
      for (const language of languages) {
        const text = starterText(starter, language);
        expect(text.days, `${starter.id} ${language}`).toHaveLength(5);
        expect(text.skills.length).toBeGreaterThan(0);
        if (language !== 'en')
          expect(text.name, `${starter.id} ${language}`).not.toBe(english.name);
        const plan = createLessonPlan({
          id: 'plan-1' as LessonPlanId,
          ...owner,
          body: starterBody(starter, language, '2026-09-07'),
        });
        expect(plan.ok, `${starter.id} in ${language}`).toBe(true);
      }
    },
  );

  it.each(starterTemplates.map((starter) => [starter.id, starter] as const))(
    '%s uses only official standards codes for its grades',
    (_id, starter) => {
      for (const code of starter.standards) {
        const standard = findStandard(code);
        expect(standard, `${starter.id}: ${code} is not a US Common Core code`).not.toBeNull();
        expect(overlaps(standard?.grades ?? [], starter.grades), `${code} grade`).toBe(true);
      }
      for (const code of starter.prStandards) {
        const standard = findPrStandard(code);
        expect(standard, `${starter.id}: ${code} is not a Puerto Rico code`).not.toBeNull();
        expect(overlaps(standard?.grades ?? [], starter.grades), `${code} grade`).toBe(true);
      }
      expect(starter.standards.length + starter.prStandards.length).toBeGreaterThan(0);
    },
  );

  it('covers every grade band, from kindergarten to high school', () => {
    for (const band of gradeBands) {
      expect(filterStarters(starterTemplates, { band }).length, band).toBeGreaterThan(0);
    }
  });

  it('only uses subjects the templates page can filter by', () => {
    for (const starter of starterTemplates) expect(starterSubjects).toContain(starter.subject);
  });
});

describe('starter details', () => {
  const counting = findStarter('counting-to-20');
  const science = findStarter('plants-and-animals');

  it('reads its grades as one grade or a range', () => {
    expect(counting && starterGrades(counting)).toBe('K');
    const method = findStarter('scientific-method');
    expect(method && starterGrades(method)).toBe('6–8');
  });

  it('belongs to the band of its first grade', () => {
    expect(counting && gradeBandOf(counting)).toBe('k-2');
    const method = findStarter('scientific-method');
    expect(method && gradeBandOf(method)).toBe('6-8');
  });

  it('filters by grade band and subject together', () => {
    const k2Math = filterStarters(starterTemplates, { band: 'k-2', subject: 'math' });
    expect(k2Math.map((starter) => starter.id)).toContain('counting-to-20');
    expect(k2Math.every((s) => s.subject === 'math' && gradeBandOf(s) === 'k-2')).toBe(true);
    expect(filterStarters(starterTemplates, {})).toEqual(starterTemplates);
  });

  it('puts Puerto Rico codes in the plan’s standards categories', () => {
    expect(science).not.toBeNull();
    if (science === null) return;
    const week = starterBody(science, 'es', '2026-09-07').weeks[0];
    expect(week?.standards).toEqual([]);
    expect(Object.values(week?.domainStandards ?? {}).flat()).toEqual(science.prStandards);
  });

  it('writes each language’s own words', () => {
    expect(counting && starterText(counting, 'fr').name).not.toBe(
      counting && starterText(counting, 'en').name,
    );
  });
});
