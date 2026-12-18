import { describe, expect, it } from 'vitest';
import type { LessonPlan } from '../lesson-plans/lesson-plan.ts';
import type {
  ClassId,
  GrowthGoalId,
  LessonPlanId,
  MaterialReviewId,
  ReflectionId,
  SchoolId,
  UserId,
} from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { byGoalOrder, goalLimits, newGoal, setGoalStatus, type GrowthGoal } from './growth-goal.ts';
import {
  checkReviewContent,
  mapOutlineText,
  newMaterialReview,
  outlineWords,
  planOutline,
  reviewCriteria,
  type ReviewContent,
} from './material-review.ts';
import { goalSuggestions } from './goal-suggestions.ts';
import { redactNames, studentPlaceholder } from './redact-names.ts';
import {
  checkAnswers,
  coachingFailed,
  newReflection,
  retryCoaching,
  setIdea,
  tryNextList,
  withCoaching,
  type Coaching,
  type Reflection,
} from './reflection.ts';

const now = new Date('2026-12-18T15:00:00Z');
const later = new Date('2026-12-19T15:00:00Z');
const owner = { schoolId: 'school-1' as SchoolId, ownerId: 'teacher-1' as UserId };
const unwrap = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};

const goal = (id: string, input = {}) =>
  unwrap(
    newGoal(
      { id: id as GrowthGoalId, ...owner },
      { title: 'Ask better questions', focus: 'questioning', targetDate: '', ...input },
      0,
      now,
    ),
  );

describe('Growth goals', () => {
  it('starts a goal as active, with a focus from the fixed list and an optional date', () => {
    const g = goal('g1', { title: '  Wait time  ', targetDate: '2027-01-30' });
    expect(g).toMatchObject({
      title: 'Wait time',
      focus: 'questioning',
      targetDate: '2027-01-30',
      status: 'active',
    });
    expect(goal('g2').targetDate).toBeNull();
  });

  it('refuses a blank title, an unknown focus, a bad date or a fourth active goal', () => {
    const facts = { id: 'g' as GrowthGoalId, ...owner };
    const input = { title: 'x', focus: 'feedback', targetDate: '' };
    expect(newGoal(facts, { ...input, title: ' ' }, 0, now)).toMatchObject({
      error: { field: 'title', code: 'required' },
    });
    expect(newGoal(facts, { ...input, focus: 'mind_reading' }, 0, now)).toMatchObject({
      error: { field: 'focus' },
    });
    expect(newGoal(facts, { ...input, targetDate: '30/01/2027' }, 0, now).ok).toBe(false);
    expect(newGoal(facts, input, goalLimits.active, now)).toMatchObject({
      error: { field: 'goals', code: 'too_large' },
    });
  });

  it('marks a goal achieved or set aside, and active again only within the limit', () => {
    const done = unwrap(setGoalStatus(goal('g1'), 'achieved', 3, later));
    expect(done).toMatchObject({ status: 'achieved', updatedAt: later });
    expect(setGoalStatus(done, 'active', 3, later).ok).toBe(false);
    expect(unwrap(setGoalStatus(done, 'active', 2, later)).status).toBe('active');
  });

  it('lists active goals first, then achieved, then set aside, newest first', () => {
    const old: GrowthGoal = { ...goal('old'), createdAt: new Date('2026-01-01') };
    const achieved: GrowthGoal = { ...goal('done'), status: 'achieved' };
    const aside: GrowthGoal = { ...goal('aside'), status: 'set_aside' };
    const sorted = [aside, achieved, old, goal('new')].sort(byGoalOrder).map((g) => g.id);
    expect(sorted).toEqual(['new', 'old', 'done', 'aside']);
  });
});

describe('Taking students’ names out', () => {
  const roster = [
    { firstName: 'Ana', lastName: 'Zayas' },
    { firstName: 'José Luis', lastName: 'Pérez-Rivera' },
    { firstName: 'J', lastName: 'O' },
  ];

  it('replaces full names, first names and last names as whole words, in any case', () => {
    expect(redactNames('Ana Zayas loved it; ANA asked twice. Zayas, Ana too.', roster)).toBe(
      `${studentPlaceholder} loved it; ${studentPlaceholder} asked twice. ${studentPlaceholder} too.`,
    );
    expect(redactNames('josé luis and Pérez-Rivera; Rivera helped', roster)).toBe(
      `${studentPlaceholder} and ${studentPlaceholder}; ${studentPlaceholder} helped`,
    );
  });

  it('leaves words that only contain a name, and single initials', () => {
    expect(redactNames('Banana Zayasville; J and O are letters', roster)).toBe(
      'Banana Zayasville; J and O are letters',
    );
    expect(redactNames('Nothing to hide', [])).toBe('Nothing to hide');
  });
});

const coaching: Coaching = {
  strengths: ['Clear modelling'],
  strategies: [
    { name: 'Think-pair-share', how: 'Pause and let pairs talk first.' },
    { name: 'Exit ticket', how: 'One question at the end.' },
  ],
  nextStep: 'Try one exit ticket tomorrow.',
};

const reflection = (id = 'r1', at = now): Reflection =>
  unwrap(
    newReflection(
      {
        id: id as ReflectionId,
        ...owner,
        lessonPlanId: null,
        goalId: null,
        language: 'en',
      },
      { wentWell: ' The hook worked ', didnt: '', tryNext: '' },
      at,
    ),
  );

describe('Lesson reflections', () => {
  it('needs at least one answer, each within its limit', () => {
    expect(checkAnswers({ wentWell: ' ', didnt: '', tryNext: '' })).toMatchObject({
      error: { field: 'wentWell', code: 'required' },
    });
    expect(checkAnswers({ wentWell: '', didnt: 'x'.repeat(1501), tryNext: '' })).toMatchObject({
      error: { field: 'didnt', code: 'too_long' },
    });
    expect(reflection()).toMatchObject({
      answers: { wentWell: 'The hook worked', didnt: '', tryNext: '' },
      coachingStatus: 'waiting',
      coaching: null,
      ideas: [],
    });
  });

  it('keeps the coach’s reply and starts every strategy off the Try next list', () => {
    const coached = unwrap(withCoaching(reflection(), coaching, later));
    expect(coached).toMatchObject({ coachingStatus: 'ready', ideas: ['none', 'none'] });
  });

  it('refuses a reply with too few strategies, a blank strength or no next step', () => {
    expect(withCoaching(reflection(), { ...coaching, strategies: [] }, later).ok).toBe(false);
    expect(withCoaching(reflection(), { ...coaching, strengths: [' '] }, later).ok).toBe(false);
    expect(withCoaching(reflection(), { ...coaching, nextStep: '' }, later).ok).toBe(false);
  });

  it('can ask again only after coaching failed', () => {
    const failed = coachingFailed(reflection(), later);
    expect(failed.coachingStatus).toBe('failed');
    expect(unwrap(retryCoaching(failed, later)).coachingStatus).toBe('waiting');
    expect(retryCoaching(reflection(), later).ok).toBe(false);
  });

  it('saves strategies to Try next and lists saved before tried, newest first', () => {
    const first = unwrap(withCoaching(reflection('r1', now), coaching, now));
    const second = unwrap(withCoaching(reflection('r2', later), coaching, later));
    const a = unwrap(setIdea(first, 1, 'done', later));
    const b = unwrap(setIdea(unwrap(setIdea(second, 0, 'saved', later)), 1, 'saved', later));
    expect(setIdea(first, 5, 'saved', later).ok).toBe(false);
    expect(setIdea(reflection(), 0, 'saved', later).ok).toBe(false);
    expect(tryNextList([a, b]).map((i) => [i.reflectionId, i.index, i.state])).toEqual([
      ['r2', 0, 'saved'],
      ['r2', 1, 'saved'],
      ['r1', 1, 'done'],
    ]);
  });
});

const review = (overrides: Partial<ReviewContent> = {}): ReviewContent => ({
  summary: 'A clear plan.',
  items: reviewCriteria.map((criterion) => ({
    criterion,
    rating: criterion === 'checks' ? 'improve' : 'strong',
    note: `About ${criterion}`,
    suggestion: criterion === 'checks' ? 'Add an exit ticket.' : null,
  })),
  ...overrides,
});

describe('Material reviews', () => {
  it('accepts one item per criterion, in order, with a suggestion when it could improve', () => {
    const made = unwrap(
      newMaterialReview(
        {
          id: 'mr1' as MaterialReviewId,
          ...owner,
          lessonPlanId: 'plan-1' as LessonPlanId,
          planTitle: 'Fractions week',
          language: 'en',
          createdAt: now,
        },
        review(),
      ),
    );
    expect(made.content.items.map((i) => i.criterion)).toEqual([...reviewCriteria]);
  });

  it('refuses a missing or reordered criterion, or an "improve" without a suggestion', () => {
    const items = review().items;
    expect(checkReviewContent(review({ items: items.slice(1) })).ok).toBe(false);
    expect(checkReviewContent(review({ items: [...items].reverse() })).ok).toBe(false);
    const noSuggestion = items.map((i) => ({ ...i, suggestion: null }));
    expect(checkReviewContent(review({ items: noSuggestion }))).toMatchObject({
      error: { field: 'items', code: 'required' },
    });
  });

  const weekly = {
    body: {
      kind: 'weekly',
      unit: 'Fractions',
      story: null,
      teacherName: 'Ms. Ana López',
      subjectIntegration: [],
      weeks: [
        {
          weekStart: '2026-12-14' as LocalDate,
          objective: 'Compare fractions',
          skills: ['Benchmarks'],
          standards: ['4.NF.A.2'],
          domainStandards: { math: ['PR.4.N.2'] },
          expectations: null,
          days: [
            {
              theme: 'Strips',
              dok: [2],
              eca: [],
              activities: [{ type: 'group_work', notes: 'Ana leads group 1' }],
              materials: ['worksheet'],
              notes: null,
            },
          ],
        },
      ],
    },
  } as unknown as Pick<LessonPlan, 'body'>;

  it('reads a plan’s teaching content without the teacher’s name', () => {
    const outline = planOutline(weekly);
    expect(JSON.stringify(outline)).not.toContain('López');
    expect(outline).toMatchObject({
      kind: 'weekly',
      weeks: [{ standards: ['4.NF.A.2', 'PR.4.N.2'], days: [{ theme: 'Strips' }] }],
    });
    expect(outlineWords(outline)).toContain('Compare fractions');
  });

  it('takes names out of every free-text field', () => {
    const clean = mapOutlineText(planOutline(weekly), (t) =>
      redactNames(t, [{ firstName: 'Ana', lastName: 'Zayas' }]),
    );
    expect(JSON.stringify(clean)).toContain(`${studentPlaceholder} leads group 1`);
  });

  it('knows a blank plan has nothing to review', () => {
    const blank = planOutline({
      body: {
        kind: 'conversational_english',
        subject: null,
        lessonDate: '2026-12-18' as LocalDate,
        lessonDateEnd: null,
        topic: null,
        learningObjectives: null,
        materials: null,
        hook: null,
        learningGoal: null,
        closure: null,
        testQuizDate: null,
        notes: null,
      },
    });
    expect(outlineWords(blank)).toBe('');
  });
});

describe('goalSuggestions', () => {
  const skill = (code: string, reteach: number, practice: number, demonstrated: number) => ({
    standard: { code, description: `Skill ${code}` },
    counts: { reteach, practice, demonstrated, not_enough: 0 },
  });
  const cls = (id: string, skills: ReturnType<typeof skill>[]) => ({
    classId: id as ClassId,
    className: `Class ${id}`,
    skills,
  });

  it('suggests differentiation where many of a class need reteaching, most first, at most 3', () => {
    const suggestions = goalSuggestions([
      cls('a', [skill('A.1', 2, 3, 1), skill('A.2', 1, 1, 8)]),
      cls('b', [skill('B.1', 5, 1, 0), skill('B.2', 3, 0, 3), skill('B.3', 4, 2, 0)]),
    ]);
    expect(suggestions.map((s) => (s.kind === 'reteach' ? s.standard.code : ''))).toEqual([
      'B.1',
      'B.3',
      'B.2',
    ]);
    expect(suggestions[0]).toMatchObject({
      kind: 'reteach',
      focus: 'differentiation',
      classId: 'b',
      className: 'Class b',
      needing: 5,
      of: 6,
    });
  });

  it('skips skills where only one student or under a third need reteaching', () => {
    expect(goalSuggestions([cls('a', [skill('A.1', 1, 0, 0), skill('A.2', 2, 3, 3)])])).toEqual([]);
  });

  it('suggests checking understanding when classes have no standards evidence yet', () => {
    expect(goalSuggestions([cls('a', []), cls('b', [])])).toEqual([
      { kind: 'no_evidence', focus: 'assessment' },
    ]);
    expect(goalSuggestions([])).toEqual([]);
  });
});
