import { describe, expect, it } from 'vitest';
import type { CheckedStandardRow } from '@thp/domain';
import {
  coveredBy,
  maxPreviewRows,
  ownStandardsErrors,
  previewRows,
  standardWords,
} from './own-standards-view.ts';

const row = (line: number, over: Partial<CheckedStandardRow> = {}): CheckedStandardRow => ({
  line,
  code: `REL.${String(line)}`,
  description: 'x',
  subject: 'religion',
  grade: '3',
  category: '',
  problem: null,
  ...over,
});

describe('standardWords', () => {
  it('knows subjects and categories in every language of the app', () => {
    expect(standardWords.subjects['Estudios sociales']).toBe('social_studies');
    expect(standardWords.subjects.Religion).toBe('religion');
    expect(standardWords.categories.Lectura).toBe('reading');
    expect(standardWords.categories.Reading).toBe('reading');
  });
});

describe('previewRows', () => {
  it('shows the rows to fix first, with what to do, and names subjects', () => {
    const rows = previewRows(
      [row(2), row(3, { problem: 'repeated', firstLine: 2 }), row(4, { subject: 'Cocina' })],
      'en',
    );
    expect(rows.map((r) => r.line)).toEqual([3, 2, 4]);
    expect(rows[0]?.problem).toContain('2');
    expect(rows[1]).toMatchObject({ subject: 'Religion', problem: null });
    expect(rows[2]?.subject).toBe('Cocina');
  });

  it('stops at a number of rows a page can draw', () => {
    const many = Array.from({ length: maxPreviewRows + 5 }, (_, i) => row(i + 2));
    expect(previewRows(many, 'en')).toHaveLength(maxPreviewRows);
  });
});

describe('ownStandardsErrors', () => {
  it('names the missing columns, and puts each problem on its field', () => {
    const missing = ownStandardsErrors(
      { code: 'csv_missing_columns', columns: ['subject', 'grade'] },
      'en',
    );
    expect(missing.text).toContain('Subject, Grade');
    expect(ownStandardsErrors({ code: 'csv_empty' }, 'es')).toHaveProperty('text');
    expect(ownStandardsErrors({ code: 'csv_too_many_rows' }, 'en').text).toContain('5,000');
    expect(ownStandardsErrors({ field: 'allowed', code: 'required' }, 'en')).toHaveProperty(
      'allowed',
    );
    expect(ownStandardsErrors({ field: 'rows', code: 'invalid_format' }, 'en')).toHaveProperty(
      'text',
    );
    expect(ownStandardsErrors({ field: 'name', code: 'required' }, 'en')).toHaveProperty('name');
  });
});

describe('coveredBy', () => {
  it('lists each subject with its grades in order', () => {
    expect(
      coveredBy([
        { subject: 'religion', grades: ['4', '5'] },
        { subject: 'math', grades: ['1'] },
        { subject: 'religion', grades: ['K'] },
      ]),
    ).toEqual({ math: ['1'], religion: ['K', '4', '5'] });
  });
});
