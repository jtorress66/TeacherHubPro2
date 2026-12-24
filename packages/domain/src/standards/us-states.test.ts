import { describe, expect, it } from 'vitest';
import { stateListIds } from './standards-list-ids.ts';
import { isUsState, listForState, usStates } from './us-states.ts';

describe('the states', () => {
  it('has the 50 states, D.C. and Puerto Rico, each with its official page', () => {
    const states = Object.entries(usStates);
    expect(states).toHaveLength(52);
    for (const [code, { page, standards }] of states) {
      if (code === 'PR') continue;
      expect(page, code).toMatch(/^https:\/\/[\w.-]+\.(?:gov|org|us|edu|net)\//u);
      expect(standards).not.toBe('puerto_rico');
    }
    expect(new Set(states.map(([, { page }]) => page)).size).toBe(52);
  });

  it('opens each built-in state on its own list, and leaves the others to the school', () => {
    for (const id of stateListIds) expect(listForState[id]).toBe(id);
    expect(listForState[usStates.TX.standards]).toBe('texas');
    expect(listForState[usStates.WA.standards]).toBe('washington');
    expect(listForState[usStates.NJ.standards]).toBe('new_jersey');
    expect(listForState[usStates.MT.standards]).toBe('montana');
    expect(listForState[usStates.VT.standards]).toBe('common_core');
    expect(listForState[usStates.FL.standards]).toBeNull();
  });

  it('knows a state by its two letters', () => {
    expect(isUsState('TX')).toBe(true);
    expect(isUsState('ZZ')).toBe(false);
    expect(isUsState('toString')).toBe(false);
  });
});
