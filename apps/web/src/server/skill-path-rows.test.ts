import { describe, expect, it } from 'vitest';
import { readySkillPaths, startsTicked } from './skill-path-rows.ts';

const focus = { focus: 'reteach' as const, standards: [{ code: 'A', description: null }] };
const ana = { focus, current: null };
const ben = { focus, current: { status: 'draft' as const } };
const cara = { focus: null, current: null };

describe('the skill paths panel', () => {
  it('ticks students with a suggestion and no open path for it yet', () => {
    expect([ana, ben, cara].map(startsTicked)).toEqual([true, false, false]);
  });

  it('counts the paths ready to draft', () => {
    expect(readySkillPaths([ana, ben, cara])).toBe(1);
    expect(readySkillPaths([])).toBe(0);
  });
});
