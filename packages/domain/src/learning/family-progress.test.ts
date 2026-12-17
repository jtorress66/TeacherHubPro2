import { describe, expect, it } from 'vitest';
import type { ClassId, FamilyCardId, SchoolId, StudentId } from '../shared/ids.ts';
import type { ClassSkill } from '../standards/class-skills.ts';
import { skillLevels, type SkillLevel } from '../standards/student-skills.ts';
import { familyCardLimits, newFamilyCard, type FamilyCard } from './family-card.ts';
import { familyLearning, familyProgressOf, familyProgressWords } from './family-progress.ts';

describe('progress as a family reads it', () => {
  it('turns each skill level into an encouraging word', () => {
    expect(skillLevels.map(familyProgressOf)).toEqual([
      'working_on_it',
      'almost_there',
      'shows_it',
      'just_started',
    ]);
  });

  it('never uses one of the class’s group names', () => {
    for (const word of familyProgressWords) {
      expect(skillLevels as readonly string[]).not.toContain(word);
      expect(word).not.toMatch(/reteach|support|reinforce|enrich|group/u);
    }
  });
});

const ana = 'student-ana' as StudentId;

const card = (standard: string, sharedOn: string | null): FamilyCard => ({
  ...newFamilyCard(
    {
      id: `card-${standard}` as FamilyCardId,
      schoolId: 'school-1' as SchoolId,
      classId: 'class-1' as ClassId,
      standard,
      language: 'en',
    },
    { title: standard, meaning: 'About it.', steps: ['Try it.'], minutes: 10 },
    new Date('2026-12-01T12:00:00Z'),
  ),
  sharedAt: sharedOn === null ? null : new Date(`${sharedOn}T12:00:00Z`),
});

const member = (studentId: StudentId) => ({
  studentId,
  name: 'Ana Zayas',
  percent: 80,
  questions: 5,
});
const skill = (code: string, level: SkillLevel): ClassSkill => {
  const groups = { reteach: [], practice: [], demonstrated: [], not_enough: [] };
  return {
    standard: { code, source: 'common_core', description: null },
    counts: { reteach: 0, practice: 0, demonstrated: 0, not_enough: 0, [level]: 1 },
    groups: { ...groups, [level]: [member(ana)] },
    questions: 5,
    assignments: 1,
  };
};

describe('what a family sees their child learning', () => {
  it('shows shared cards only, newest shared first, each with the child’s progress word', () => {
    const learning = familyLearning(
      [card('A.1', '2026-12-02'), card('B.1', null), card('C.1', '2026-12-05')],
      [skill('A.1', 'demonstrated'), skill('B.1', 'reteach'), skill('C.1', 'practice')],
      ana,
    );
    expect(learning.map((l) => [l.card.standard, l.progress])).toEqual([
      ['C.1', 'almost_there'],
      ['A.1', 'shows_it'],
    ]);
  });

  it('says "just started" on a skill the child has no confirmed results on yet', () => {
    expect(familyLearning([card('A.1', '2026-12-02')], [], ana)[0]?.progress).toBe('just_started');
    expect(
      familyLearning(
        [card('A.1', '2026-12-02')],
        [skill('A.1', 'reteach')],
        'student-ben' as StudentId,
      )[0]?.progress,
    ).toBe('just_started');
  });

  it('shows at most a handful of cards', () => {
    const many = Array.from({ length: familyCardLimits.shown + 2 }, (_, i) =>
      card(`S.${String(i)}`, `2026-12-${String(10 + i)}`),
    );
    expect(familyLearning(many, [], ana)).toHaveLength(familyCardLimits.shown);
  });
});
