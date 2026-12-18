import type { StudentId } from '@thp/domain';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** The class's switch and daily limit; a blank limit is not a number, which the rules refuse. */
export const helperSettings = (data: FormData) => ({
  enabled: data.get('enabled') === 'on',
  dailyLimit: text(data, 'dailyLimit').trim() === '' ? NaN : Number(text(data, 'dailyLimit')),
});

/** The topic a student chose and their question, as typed. */
export const helperQuestion = (data: FormData) => ({
  standard: text(data, 'standard'),
  message: text(data, 'message'),
});

/** The student to turn the helper on or off for. */
export const studentSwitch = (data: FormData) => ({
  studentId: text(data, 'studentId') as StudentId,
  on: text(data, 'on') === 'true',
});
