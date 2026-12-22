import { describe, expect, it } from 'vitest';
import { studentTabOf } from './student-tabs.ts';

describe('the Student 360 tabs', () => {
  it('opens the learning profile unless another known tab is asked for', () => {
    expect(studentTabOf(undefined)).toBe('profile');
    expect(studentTabOf('work')).toBe('work');
    expect(studentTabOf('observations')).toBe('observations');
    expect(studentTabOf('notes')).toBe('notes');
    expect(studentTabOf('secrets')).toBe('profile');
  });
});
