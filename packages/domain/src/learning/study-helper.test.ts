import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, StudyHelperTurnId } from '../shared/ids.ts';
import {
  checkHelperMessage,
  helperFlag,
  helperIsOpenFor,
  newHelperSettings,
  newHelperTurn,
  questionsLeftToday,
  scrubPersonalDetails,
  setStudentHelper,
  studyHelperLimits,
  updateHelperSettings,
  type StudyHelperTurn,
} from './study-helper.ts';

const schoolId = 'school-1' as SchoolId;
const classId = 'class-1' as ClassId;
const ana = 'student-ana' as StudentId;
const ben = 'student-ben' as StudentId;
const now = new Date('2026-12-17T15:00:00Z');

const settings = () =>
  newHelperSettings({ schoolId, classId, timeZone: 'America/Puerto_Rico', now });

const turn = (
  id: string,
  at: string,
  overrides: Partial<StudyHelperTurn> = {},
): StudyHelperTurn => ({
  ...newHelperTurn({
    id: id as StudyHelperTurnId,
    schoolId,
    classId,
    studentId: ana,
    standard: 'CCSS.Math.Content.3.NF.A.1',
    message: 'What is a fraction?',
    language: 'en',
    now: new Date(at),
  }),
  ...overrides,
});

describe('Study helper settings', () => {
  it('starts off, at 20 questions a day, until the teacher turns it on', () => {
    const fresh = settings();
    expect(fresh).toMatchObject({ enabled: false, dailyLimit: 20, offStudents: [] });
    expect(helperIsOpenFor(fresh, ana)).toBe(false);
    expect(helperIsOpenFor(null, ana)).toBe(false);
  });

  it('lets the teacher turn it on and lower the daily limit, never above 20', () => {
    const on = updateHelperSettings(settings(), { enabled: true, dailyLimit: 8 }, 'UTC', now);
    expect(on).toMatchObject({
      ok: true,
      value: { enabled: true, dailyLimit: 8, timeZone: 'UTC' },
    });
    for (const dailyLimit of [0, 21, 2.5]) {
      expect(updateHelperSettings(settings(), { enabled: true, dailyLimit }, 'UTC', now)).toEqual({
        ok: false,
        error: { field: 'dailyLimit', code: 'out_of_range', range: { min: 1, max: 20 } },
      });
    }
  });

  it('turns the helper off for one student and back on', () => {
    const on = updateHelperSettings(settings(), { enabled: true, dailyLimit: 20 }, 'UTC', now);
    if (!on.ok) throw new Error('expected settings');
    const off = setStudentHelper(on.value, ana, false, now);
    expect(helperIsOpenFor(off, ana)).toBe(false);
    expect(helperIsOpenFor(off, ben)).toBe(true);
    expect(setStudentHelper(off, ana, false, now).offStudents).toEqual([ana]);
    expect(helperIsOpenFor(setStudentHelper(off, ana, true, now), ana)).toBe(true);
  });
});

describe('Study helper questions', () => {
  it('counts today’s questions in the class’s time zone, leaving out failed ones', () => {
    const turns = [
      // 19 December 2026 03:30 UTC is still the 18th in Puerto Rico.
      turn('t1', '2026-12-18T04:30:00Z'),
      turn('t2', '2026-12-18T12:00:00Z'),
      turn('t3', '2026-12-19T03:30:00Z'),
      turn('t4', '2026-12-18T13:00:00Z', { status: 'failed' }),
      turn('t5', '2026-12-17T23:00:00Z'),
    ];
    const at = new Date('2026-12-19T03:45:00Z');
    const limited = { ...settings(), dailyLimit: 5 };
    expect(questionsLeftToday(limited, turns, at)).toBe(2);
    expect(questionsLeftToday({ ...limited, dailyLimit: 2 }, turns, at)).toBe(0);
  });

  it('takes a trimmed question up to 500 characters', () => {
    expect(checkHelperMessage('  How do I compare 1/2 and 1/3?  ')).toEqual({
      ok: true,
      value: 'How do I compare 1/2 and 1/3?',
    });
    expect(checkHelperMessage('   ')).toMatchObject({ ok: false, error: { code: 'required' } });
    expect(checkHelperMessage('x'.repeat(studyHelperLimits.message + 1))).toMatchObject({
      ok: false,
      error: { code: 'too_long' },
    });
  });

  it('removes email addresses, phone numbers and links before the AI sees a question', () => {
    expect(
      scrubPersonalDetails(
        'Mail me at ana.z@example.com or call 787-555-0199 or +1 (787) 555 0199, see https://x.io/a',
      ),
    ).toBe('Mail me at [removed] or call [removed] or [removed], see [removed]');
  });

  it('keeps the numbers in a math question', () => {
    const question = 'Is 3/4 bigger than 5/8? What about 125 + 375 = 500 and 0.25?';
    expect(scrubPersonalDetails(question)).toBe(question);
  });
});

describe('Study helper flags', () => {
  it('flags a conversation with a wellbeing concern first', () => {
    expect(
      helperFlag([turn('t1', '2026-12-18T12:00:00Z', { status: 'answered', kind: 'concern' })]),
    ).toBe('concern');
  });

  it('flags three or more off-topic questions, and nothing otherwise', () => {
    const offTopic = (id: string) =>
      turn(id, '2026-12-18T12:00:00Z', { status: 'answered', kind: 'off_topic' });
    expect(helperFlag([offTopic('t1'), offTopic('t2')])).toBeNull();
    expect(helperFlag([offTopic('t1'), offTopic('t2'), offTopic('t3')])).toBe('off_topic');
    expect(helperFlag([])).toBeNull();
  });
});
