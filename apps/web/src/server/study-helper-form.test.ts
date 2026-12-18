import { describe, expect, it } from 'vitest';
import { helperQuestion, helperSettings, studentSwitch } from './study-helper-form.ts';

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
};

describe('study helper forms', () => {
  it('reads the class switch and the daily limit', () => {
    expect(helperSettings(form({ enabled: 'on', dailyLimit: '8' }))).toEqual({
      enabled: true,
      dailyLimit: 8,
    });
    expect(helperSettings(form({ dailyLimit: '' }))).toEqual({ enabled: false, dailyLimit: NaN });
  });

  it('reads a student’s topic and question', () => {
    expect(helperQuestion(form({ standard: '3.NF.A.1', message: ' Why? ' }))).toEqual({
      standard: '3.NF.A.1',
      message: ' Why? ',
    });
    expect(helperQuestion(form({}))).toEqual({ standard: '', message: '' });
  });

  it('reads which student to turn on or off', () => {
    expect(studentSwitch(form({ studentId: 's-1', on: 'false' }))).toEqual({
      studentId: 's-1',
      on: false,
    });
    expect(studentSwitch(form({ studentId: 's-1', on: 'true' }))).toEqual({
      studentId: 's-1',
      on: true,
    });
  });
});
