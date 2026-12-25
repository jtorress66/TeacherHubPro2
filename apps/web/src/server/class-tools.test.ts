import { describe, expect, it } from 'vitest';
import { classTools } from './class-tools.ts';

const paths = (has2: boolean) =>
  classTools(has2).map(({ id, tools }) => [id, tools.map(({ path }) => path)]);

describe('classTools', () => {
  it('puts everything a teacher does with a class in four named groups', () => {
    expect(paths(true)).toEqual([
      [
        'everyday',
        ['attendance', 'attendance/report', 'assignments', 'student-links', 'sub-packet'],
      ],
      ['grades', ['gradebook', 'report-cards']],
      ['learning', ['curriculum-map', 'standards', 'skills', 'helper', 'projects']],
      ['families', ['portal-links', 'pickup-list']],
    ]);
  });

  it('leaves out the 2.0 pages where the school does not have them', () => {
    expect(paths(false)[2]).toEqual(['learning', ['standards']]);
  });
});
