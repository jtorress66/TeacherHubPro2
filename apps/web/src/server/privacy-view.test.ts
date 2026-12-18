import { describe, expect, it } from 'vitest';
import type { AccessLogRow } from '@thp/application';
import type { ClassId, LocalDate, SchoolId, StudentId, UserId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { accessLogCsv } from './privacy-view.ts';

const row = (kind: AccessLogRow['view']['kind'], studentName: string): AccessLogRow => ({
  view: {
    schoolId: 'school-1' as SchoolId,
    viewerId: 'u-1' as UserId,
    studentId: 's-1' as StudentId,
    classId: 'c-1' as ClassId,
    kind,
    day: '2026-12-18' as LocalDate,
    at: new Date('2026-12-18T14:00:00Z'),
  },
  viewerName: 'Rosa Vega',
  studentName,
  className: 'Ciencias 5',
});

describe('accessLogCsv', () => {
  it('lists each entry with the day, person, student, class and record, newest first as given', () => {
    const lines = accessLogCsv(
      [row('report_card', 'Ana Zayas'), row('student_record', '=Ben')],
      createTranslator('en'),
    )
      .replace(/^\uFEFF/u, '')
      .split('\r\n');
    expect(lines).toEqual([
      'Day,Person,Student,Class,Record',
      '2026-12-18,Rosa Vega,Ana Zayas,Ciencias 5,Report card',
      "2026-12-18,Rosa Vega,'=Ben,Ciencias 5,Student record",
      '',
    ]);
  });

  it('writes the headers and records in the person’s language', () => {
    const [header, line] = accessLogCsv(
      [row('learning_profile', 'Ana Zayas')],
      createTranslator('es'),
    )
      .replace(/^\uFEFF/u, '')
      .split('\r\n');
    expect(header).toBe('Día,Persona,Estudiante,Clase,Registro');
    expect(line).toContain('Perfil de aprendizaje');
  });
});
