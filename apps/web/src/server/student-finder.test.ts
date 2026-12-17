import { describe, expect, it } from 'vitest';
import { findStudents } from './student-finder.ts';

const students = [
  { id: '1', firstName: 'Ana', lastName: 'Zayas', classId: 'math' },
  { id: '2', firstName: 'José', lastName: 'Ríos', classId: 'math' },
  { id: '3', firstName: 'Ben', lastName: 'Acosta', classId: 'science' },
];
const ids = (found: readonly { id: string }[]) => found.map((s) => s.id);

describe('finding a student for Student 360', () => {
  it('lists everyone with no search and all classes', () => {
    expect(ids(findStudents(students, '', null))).toEqual(['1', '2', '3']);
  });

  it('matches first or last name, ignoring capitals and accents', () => {
    expect(ids(findStudents(students, 'jose', null))).toEqual(['2']);
    expect(ids(findStudents(students, 'RIOS', null))).toEqual(['2']);
    expect(ids(findStudents(students, '  acos ', null))).toEqual(['3']);
    expect(ids(findStudents(students, 'ana zay', null))).toEqual(['1']);
  });

  it('narrows to one class, with the search too', () => {
    expect(ids(findStudents(students, '', 'math'))).toEqual(['1', '2']);
    expect(ids(findStudents(students, 'ben', 'math'))).toEqual([]);
  });
});
