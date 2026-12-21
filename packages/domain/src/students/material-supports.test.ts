import { describe, expect, it } from 'vitest';
import {
  materialAreasOf,
  materialSupportAreas,
  parseMaterialSupports,
} from './material-supports.ts';
import { supportAreas } from './student-tools.ts';

describe('the learning-support areas a teacher can ask AI material for', () => {
  it('offers every area of need except classroom arrangements, which material cannot change', () => {
    expect(materialSupportAreas).toEqual(supportAreas.filter((area) => area !== 'classroom'));
  });

  it('keeps the chosen areas in one fixed order, without repeats, so the same choice reads the same', () => {
    expect(parseMaterialSupports('supports', ['math', 'reading', 'math'])).toEqual({
      ok: true,
      value: ['reading', 'math'],
    });
  });

  it('means no areas when none are sent', () => {
    expect(parseMaterialSupports('supports', undefined)).toEqual({ ok: true, value: [] });
    expect(parseMaterialSupports('supports', [])).toEqual({ ok: true, value: [] });
  });

  it('refuses an area it does not know, including a condition name', () => {
    expect(parseMaterialSupports('supports', ['reading', 'dyslexia'])).toEqual({
      ok: false,
      error: { field: 'supports', code: 'not_allowed' },
    });
    expect(parseMaterialSupports('supports', ['classroom'])).toEqual({
      ok: false,
      error: { field: 'supports', code: 'not_allowed' },
    });
  });

  it('turns a student’s supports into the areas AI material should support, classroom left out', () => {
    expect(materialAreasOf(['one_at_a_time', 'calculator', 'easy_font', 'small_group'])).toEqual([
      'reading',
      'math',
      'attention',
    ]);
    expect(materialAreasOf([])).toEqual([]);
  });
});
