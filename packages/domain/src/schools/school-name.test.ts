import { describe, expect, it } from 'vitest';
import { isPlaceholderSchoolName, schoolNameKey, schoolNameWithTown } from './school-name.ts';

describe('school names', () => {
  it('treats names as the same whatever the capitals, accents, spaces or punctuation', () => {
    expect(schoolNameKey('  Colegio  San José ')).toBe('colegio san jose');
    expect(schoolNameKey("St. Mary's")).toBe(schoolNameKey('st marys'));
    expect(schoolNameKey('Colegio San José')).not.toBe(schoolNameKey('Colegio San Juan'));
  });

  it('keeps names in other scripts', () => {
    expect(schoolNameKey('我的学校')).toBe('我的学校');
  });

  it('knows "My School" in any of the given languages, however it is typed', () => {
    const placeholders = ['My School', 'Mi Escuela'];
    expect(isPlaceholderSchoolName('my school', placeholders)).toBe(true);
    expect(isPlaceholderSchoolName(' MI ESCUELA ', placeholders)).toBe(true);
    expect(isPlaceholderSchoolName('Escuela Luna', placeholders)).toBe(false);
  });

  it('adds the town after the name', () => {
    expect(schoolNameWithTown('Colegio San José', ' Ponce ')).toBe('Colegio San José (Ponce)');
  });
});
