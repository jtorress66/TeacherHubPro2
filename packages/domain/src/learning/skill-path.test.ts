import { describe, expect, it } from 'vitest';
import type { ClassSkill, SkillGroupMember } from '../standards/class-skills.ts';
import type { SkillLevel } from '../standards/student-skills.ts';
import type { StudentId } from '../shared/ids.ts';
import {
  classPathFocuses,
  focusLevels,
  isPathFocus,
  maxPathStandards,
  pathFocus,
  skillPathLessons,
} from './skill-path.ts';

const skill = (code: string, level: SkillLevel, percent: number | null) => ({
  standard: { code, description: `About ${code}` },
  level,
  percent,
});

describe('a path suggested from skill levels', () => {
  it('reteaches the standards a student needs reteaching, lowest score first', () => {
    expect(
      pathFocus([
        skill('4.NF.A.2', 'reteach', 65),
        skill('4.NF.A.1', 'reteach', 40),
        skill('4.OA.A.1', 'practice', 75),
        skill('4.NBT.A.1', 'demonstrated', 90),
      ]),
    ).toEqual({
      focus: 'reteach',
      standards: [
        { code: '4.NF.A.1', description: 'About 4.NF.A.1' },
        { code: '4.NF.A.2', description: 'About 4.NF.A.2' },
      ],
    });
  });

  it('practises when nothing needs reteaching', () => {
    expect(
      pathFocus([skill('4.OA.A.1', 'practice', 75), skill('4.NBT.A.1', 'demonstrated', 90)]),
    ).toEqual({
      focus: 'practice',
      standards: [{ code: '4.OA.A.1', description: 'About 4.OA.A.1' }],
    });
  });

  it('stretches a student who demonstrated every standard', () => {
    expect(pathFocus([skill('4.NBT.A.1', 'demonstrated', 90)])?.focus).toBe('stretch');
  });

  it('suggests nothing without enough evidence', () => {
    expect(pathFocus([skill('4.NF.A.1', 'not_enough', null)])).toBeNull();
    expect(pathFocus([])).toBeNull();
  });

  it(`covers at most ${String(maxPathStandards)} standards, ties by code`, () => {
    const found = pathFocus([
      skill('D', 'reteach', 50),
      skill('C', 'reteach', 50),
      skill('B', 'reteach', 50),
      skill('A', 'reteach', 50),
    ]);
    expect(found?.standards.map((s) => s.code)).toEqual(['A', 'B', 'C']);
  });

  it('starts reteach below grade level, practice on it and stretch above it, in short paths', () => {
    expect(focusLevels).toEqual({ reteach: 2, practice: 3, stretch: 4 });
    expect(skillPathLessons).toBe(4);
  });

  it('knows its focuses', () => {
    expect(isPathFocus('stretch')).toBe(true);
    expect(isPathFocus('demonstrated')).toBe(false);
    expect(isPathFocus(null)).toBe(false);
  });
});

const member = (id: string, percent: number | null): SkillGroupMember => ({
  studentId: id as StudentId,
  name: id,
  percent,
  questions: 10,
});

const classSkill = (
  code: string,
  groups: Partial<Record<SkillLevel, SkillGroupMember[]>>,
): ClassSkill => ({
  standard: { code, source: 'typed', description: null },
  counts: { reteach: 0, practice: 0, demonstrated: 0, not_enough: 0 },
  groups: { reteach: [], practice: [], demonstrated: [], not_enough: [], ...groups },
  questions: 10,
  assignments: 1,
});

describe('suggested paths across a class', () => {
  it('gives each student the path their own levels call for', () => {
    const found = classPathFocuses([
      classSkill('A', { reteach: [member('ana', 50)], practice: [member('ben', 75)] }),
      classSkill('B', { demonstrated: [member('ana', 90), member('ben', 95)] }),
      classSkill('C', { demonstrated: [member('cara', 88)], not_enough: [member('dan', null)] }),
    ]);
    expect(found.get('ana' as StudentId)).toEqual({
      focus: 'reteach',
      standards: [{ code: 'A', description: null }],
    });
    expect(found.get('ben' as StudentId)?.focus).toBe('practice');
    expect(found.get('cara' as StudentId)?.focus).toBe('stretch');
    expect(found.has('dan' as StudentId)).toBe(false);
  });
});
