import { describe, expect, it } from 'vitest';
import { accessibilityReport } from './accessibility-report.ts';

describe('accessibilityReport', () => {
  it('is the report in docs, for the public page, measured against WCAG 2.2', async () => {
    const report = await accessibilityReport();

    expect(report.title).toBe('TeacherHubPro accessibility conformance report');
    expect(report.body).toContain('WCAG 2.2');
    expect(report.body).not.toMatch(/^# /mu);
  });
});
