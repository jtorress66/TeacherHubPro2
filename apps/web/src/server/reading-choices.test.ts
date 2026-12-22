import { describe, expect, it } from 'vitest';
import { noStudentTools, studentTools } from '@thp/domain';
import {
  choicesFrom,
  choicesStore,
  readStoredChoices,
  readingClasses,
  speechRate,
  storedChoices,
} from './reading-choices.ts';

const teacher = choicesFrom(
  studentTools(['easy_font', 'reading_ruler'], { spokenAnswers: false }).display,
);

describe('a student’s reading choices', () => {
  it('start from the teacher’s supports', () => {
    expect(teacher).toEqual({
      font: 'easy',
      largerText: false,
      highContrast: false,
      readingRuler: true,
      slowerSpeech: false,
      focusMode: false,
    });
    expect(choicesFrom(noStudentTools.display).font).toBe('standard');
  });

  it('become classes on the page', () => {
    expect(readingClasses(teacher)).toBe('reading-tools rt-font-easy rt-ruler');
    expect(
      readingClasses({
        font: 'dyslexic',
        largerText: true,
        highContrast: true,
        readingRuler: false,
        slowerSpeech: true,
        focusMode: true,
      }),
    ).toBe('reading-tools rt-font-dyslexic rt-large rt-contrast rt-focus');
    expect(readingClasses(choicesFrom(noStudentTools.display))).toBe('reading-tools');
  });

  it('read aloud more slowly when chosen', () => {
    expect(speechRate(teacher)).toBe(1);
    expect(speechRate({ ...teacher, slowerSpeech: true })).toBe(0.75);
  });

  it('keep what the student saved on this device, and nothing it cannot use', () => {
    const saved = storedChoices({ ...teacher, font: 'dyslexic', largerText: true });
    expect(readStoredChoices(saved, teacher)).toEqual({
      ...teacher,
      font: 'dyslexic',
      largerText: true,
    });
    expect(readStoredChoices(null, teacher)).toEqual(teacher);
    expect(readStoredChoices('not json', teacher)).toEqual(teacher);
    expect(readStoredChoices('{"font":"comic","largerText":"yes"}', teacher)).toEqual(teacher);
  });
});

describe('where a device keeps the choices', () => {
  const memory = () => {
    const kept = new Map<string, string>();
    return {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    };
  };
  const changed = { ...teacher, largerText: true };

  it('keeps each player’s own on a shared device, so the next student starts fresh', () => {
    const storage = memory();
    const ana = choicesStore(() => storage, 'live.ana');
    const ben = choicesStore(() => storage, 'live.ben');
    ana.save(changed);
    expect(ana.read(teacher)).toEqual(changed);
    expect(ben.read(teacher)).toEqual(teacher);
    ana.clear();
    expect(ana.read(teacher)).toEqual(teacher);
  });

  it('still works where the browser refuses storage', () => {
    const store = choicesStore(() => {
      throw new Error('refused');
    }, 'live.ana');
    expect(() => {
      store.save(changed);
      store.clear();
    }).not.toThrow();
    expect(store.read(teacher)).toEqual(teacher);
  });
});
