import { describe, expect, it } from 'vitest';
import { studentSupports } from './student-profile.ts';
import {
  liveTools,
  noStudentTools,
  onStudentPages,
  spellingNotCounted,
  studentTools,
  supportArea,
  supportAreas,
  supportsByArea,
} from './student-tools.ts';

describe('the supports catalogue', () => {
  it('puts every support in exactly one area, so no need is left out of the form', () => {
    const grouped = supportsByArea().flatMap((group) => group.supports);
    expect([...grouped].sort()).toEqual([...studentSupports].sort());
    expect(new Set(grouped).size).toBe(studentSupports.length);
  });

  it('groups needs by area, never by condition', () => {
    expect(supportAreas).toEqual([
      'reading',
      'writing',
      'math',
      'attention',
      'language',
      'memory',
      'classroom',
    ]);
    expect(supportArea.easy_font).toBe('reading');
    expect(supportArea.spelling_not_counted).toBe('writing');
    expect(supportArea.calculator).toBe('math');
    expect(supportArea.one_at_a_time).toBe('attention');
    expect(supportArea.slower_speech).toBe('language');
    expect(supportArea.extra_time).toBe('memory');
  });

  it('keeps each area’s supports in the catalogue’s order', () => {
    const reading = supportsByArea().find((group) => group.area === 'reading');
    expect(reading?.supports).toEqual([
      'read_aloud',
      'easy_font',
      'larger_text',
      'high_contrast',
      'reading_ruler',
    ]);
  });
});

describe('the tools a student gets from their supports', () => {
  it('gives nothing when no support is set', () => {
    expect(studentTools([], { spokenAnswers: true })).toEqual(noStudentTools);
  });

  it('turns display supports into the reading tools’ starting choices', () => {
    const tools = studentTools(
      ['easy_font', 'larger_text', 'high_contrast', 'reading_ruler', 'slower_speech', 'focus_mode'],
      { spokenAnswers: false },
    );
    expect(tools.display).toEqual({
      easyFont: true,
      largerText: true,
      highContrast: true,
      readingRuler: true,
      slowerSpeech: true,
      focusMode: true,
    });
  });

  it('opens the math and attention tools the teacher chose, and only those', () => {
    const tools = studentTools(['calculator', 'one_at_a_time', 'breaks'], { spokenAnswers: true });
    expect(tools).toMatchObject({
      calculator: true,
      numberLine: false,
      timesTable: false,
      oneAtATime: true,
      breaks: true,
      spokenAnswers: false,
    });
  });

  it('allows spoken answers only when the student needs them and the school turned them on', () => {
    expect(studentTools(['spoken_answers'], { spokenAnswers: true }).spokenAnswers).toBe(true);
    expect(studentTools(['spoken_answers'], { spokenAnswers: false }).spokenAnswers).toBe(false);
  });

  it('opens read-aloud highlighting and the math aids the teacher chose', () => {
    expect(
      studentTools(['read_aloud', 'number_line', 'times_table'], { spokenAnswers: false }),
    ).toMatchObject({ readAloud: true, numberLine: true, timesTable: true });
  });
});

describe('supports in a live game', () => {
  it('open the display, read-aloud and math tools, and full speed points for extra time', () => {
    expect(liveTools(['easy_font', 'read_aloud', 'calculator', 'extra_time'])).toEqual({
      display: { ...noStudentTools.display, easyFont: true },
      readAloud: true,
      calculator: true,
      numberLine: false,
      timesTable: false,
      extraTime: true,
    });
  });

  it('are all off for a student without supports, and leave out what a game does not use', () => {
    const none = liveTools([]);
    expect(none.extraTime).toBe(false);
    expect(none.display).toEqual(noStudentTools.display);
    expect(liveTools(['seating', 'spelling_not_counted', 'spoken_answers', 'breaks'])).toEqual(
      none,
    );
  });
});

describe('grading the ideas, not the spelling', () => {
  it('is on only for a student whose teacher chose it', () => {
    expect(spellingNotCounted(['spelling_not_counted'])).toBe(true);
    expect(spellingNotCounted(['extra_time'])).toBe(false);
    expect(spellingNotCounted([])).toBe(false);
  });
});

describe('which supports show on the student’s own pages', () => {
  it('marks the ones that open a tool there, not classroom notes or grading', () => {
    expect(onStudentPages('calculator')).toBe(true);
    expect(onStudentPages('easy_font')).toBe(true);
    expect(onStudentPages('breaks')).toBe(true);
    expect(onStudentPages('spelling_not_counted')).toBe(false);
    expect(onStudentPages('seating')).toBe(false);
    expect(onStudentPages('extra_time')).toBe(false);
  });
});
