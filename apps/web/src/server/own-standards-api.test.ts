import { describe, expect, it } from 'vitest';
import { createSchoolStandards, standardsBook, type SchoolId, type UserId } from '@thp/domain';
import { ownCodesFor } from './own-standards-api.ts';

const list = createSchoolStandards({
  schoolId: 'school-1' as SchoolId,
  name: 'Religion',
  rows: [
    {
      line: 2,
      code: 'REL.3.1',
      description: 'Sacraments',
      subject: 'religion',
      grade: '3',
      category: 'reading',
    },
  ],
  allowed: true,
  by: 'u-1' as UserId,
  now: new Date('2026-12-26T12:00:00Z'),
});
if (!list.ok) throw new Error('invalid list');
const own = standardsBook(list.value);
const ask = (query: Record<string, string>, book = own) =>
  ownCodesFor(book, new URLSearchParams(query));

describe('ownCodesFor', () => {
  it('gives the school’s codes for a subject and grade, with their category', () => {
    expect(ask({ subject: 'religion', grade: '3' })).toEqual({
      status: 200,
      codes: [{ code: 'REL.3.1', description: 'Sacraments', domain: 'reading' }],
    });
  });

  it('gives none for a school without a list, and refuses an unknown subject or grade', () => {
    expect(ask({ subject: 'religion', grade: '3' }, standardsBook(null))).toEqual({
      status: 200,
      codes: [],
    });
    expect(ask({ subject: 'cooking', grade: '3' })).toEqual({ status: 400 });
    expect(ask({ subject: 'religion', grade: '14' })).toEqual({ status: 400 });
  });
});
