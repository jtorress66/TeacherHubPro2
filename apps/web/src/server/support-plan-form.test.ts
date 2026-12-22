import { describe, expect, it } from 'vitest';
import { activityRows, supportPlanEdits } from './support-plan-form.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('supportPlanEdits', () => {
  it('reads the plan the teacher edited, with every activity row and the ticked materials', () => {
    const edits = supportPlanEdits(
      form([
        ['goal', 'Compare fractions'],
        ['strategy', 'Strips first.'],
        ['activityText', 'Build with strips'],
        ['activityMinutes', '10'],
        ['activityText', ''],
        ['activityMinutes', ''],
        ['materials', 'worksheet'],
        ['materials', 'game'],
        ['check', 'A short quiz'],
        ['reviewDate', '2026-12-30'],
        ['support-number_line', 's-ana'],
        ['support-number_line', 's-ben'],
        ['support-magic', 's-ana'],
      ]),
    );

    expect(edits).toEqual({
      goal: 'Compare fractions',
      strategy: 'Strips first.',
      activities: [
        { text: 'Build with strips', minutes: 10 },
        { text: '', minutes: 0 },
      ],
      materials: ['worksheet', 'game'],
      check: 'A short quiz',
      reviewDate: '2026-12-30',
      supports: [{ support: 'number_line', students: ['s-ana', 's-ben'] }],
    });
  });

  it('treats missing fields as empty, so the plan’s own checks name them', () => {
    expect(supportPlanEdits(form([]))).toEqual({
      goal: '',
      strategy: '',
      activities: [],
      materials: [],
      check: '',
      reviewDate: '',
      supports: [],
    });
  });
});

describe('activityRows', () => {
  it('shows the draft’s activities, then blank rows up to four', () => {
    expect(activityRows([{ text: 'Strips', minutes: 10 }])).toEqual([
      { text: 'Strips', minutes: '10' },
      { text: '', minutes: '' },
      { text: '', minutes: '' },
      { text: '', minutes: '' },
    ]);
  });

  it('shows what the teacher sent when the form comes back with a problem', () => {
    expect(
      activityRows([{ text: 'Strips', minutes: 10 }], {
        activityText: ['Sort', ''],
        activityMinutes: ['90', ''],
      }),
    ).toEqual([
      { text: 'Sort', minutes: '90' },
      { text: '', minutes: '' },
      { text: '', minutes: '' },
      { text: '', minutes: '' },
    ]);
  });
});
