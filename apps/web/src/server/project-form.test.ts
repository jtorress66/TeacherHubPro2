import { describe, expect, it } from 'vitest';
import { assignForm, projectContentForm, projectRequestForm } from './project-form.ts';

const form = (entries: readonly (readonly [string, string])[]) => {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
};

describe('project forms', () => {
  it('reads the ticked and typed standards, the angle and the days', () => {
    expect(
      projectRequestForm(
        form([
          ['standards', '3.NF.A.1'],
          ['typed', ' 4.NF.A.2, ,MY.CODE '],
          ['angle', 'the school garden'],
          ['days', '4'],
        ]),
      ),
    ).toEqual({
      standards: ['3.NF.A.1', '4.NF.A.2', 'MY.CODE'],
      angle: 'the school garden',
      days: 4,
    });
    const supported = projectRequestForm(
      form([
        ['standards', '3.NF.A.1'],
        ['days', '4'],
        ['supports', 'writing'],
      ]),
    );
    expect(supported.supports).toEqual(['writing']);
    expect(projectRequestForm(form([['days', '']]))).toEqual({
      standards: [],
      angle: '',
      days: NaN,
    });
  });

  it('reads the edited project: one step or material per line, the parts and the rubric', () => {
    const content = projectContentForm(
      form([
        ['title', 'Shelves'],
        ['scenario', 'The store needs shelves.'],
        ['dayCount', '2'],
        ['day-0', 'Measure\r\n\r\nCut'],
        ['day-1', 'Present'],
        ['materials', 'Ruler\nPaper\n'],
        ['deliverable-0', 'Draw it'],
        ['deliverable-1', ''],
        ['deliverable-2', 'Explain it'],
        ['criterion-0-name', 'Fractions'],
        ['criterion-0-level-0', 'All exact'],
        ['criterion-0-level-1', 'Mostly'],
        ['criterion-0-level-2', 'Some'],
        ['criterion-0-level-3', 'None'],
        ['criterion-1-name', ''],
      ]),
    );
    expect(content).toEqual({
      title: 'Shelves',
      scenario: 'The store needs shelves.',
      days: [['Measure', 'Cut'], ['Present']],
      materials: ['Ruler', 'Paper'],
      deliverables: ['Draw it', '', 'Explain it'],
      criteria: [
        { name: 'Fractions', descriptors: ['All exact', 'Mostly', 'Some', 'None'] },
        { name: '', descriptors: ['', '', '', ''] },
        { name: '', descriptors: ['', '', '', ''] },
        { name: '', descriptors: ['', '', '', ''] },
      ],
    });
  });

  it('reads the category, points, due date and whether to keep the rubric', () => {
    expect(
      assignForm(
        form([
          ['categoryId', 'cat-1'],
          ['points', '20'],
          ['dueDate', ''],
          ['saveRubric', 'on'],
        ]),
      ),
    ).toEqual({ categoryId: 'cat-1', points: 20, dueDate: null, saveRubric: true });
    expect(assignForm(form([['dueDate', '2026-12-30']]))).toMatchObject({
      points: NaN,
      dueDate: '2026-12-30',
      saveRubric: false,
    });
  });
});
