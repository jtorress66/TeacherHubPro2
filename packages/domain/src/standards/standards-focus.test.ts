import { describe, expect, it } from 'vitest';
import { focusOnCodes, focusOnRequest } from './standards-focus.ts';

describe('where a plan’s code lists open', () => {
  it('opens on the subject and grade the teacher asked the AI for', () => {
    const spanish = focusOnRequest({
      standardsList: 'puerto_rico',
      subject: 'spanish',
      grade: '3',
    });
    expect(spanish.list).toBe('puerto_rico');
    expect(spanish.grade).toBe('3');
    expect(spanish.places.puerto_rico).toEqual({ subject: 'spanish', grade: '3' });
    // Common Core has no Spanish class codes, so it has no place to open.
    expect(spanish.places.common_core).toBeUndefined();
  });

  it('knows the place in every list, for a teacher who changes lists', () => {
    const { list, places } = focusOnRequest({
      standardsList: 'common_core',
      subject: 'ela',
      grade: '5',
    });
    expect(list).toBe('common_core');
    expect(places).toEqual({
      common_core: { subject: 'ela', grade: '5' },
      puerto_rico: { subject: 'english', grade: '5' },
      texas: { subject: 'ela', grade: '5' },
      washington: { subject: 'ela', grade: '5' },
      new_jersey: { subject: 'ela', grade: '5' },
    });
  });

  it('opens Puerto Rico science on the school level where it has no codes by grade', () => {
    const place = (grade: '6' | '8' | '10') =>
      focusOnRequest({ standardsList: 'puerto_rico', subject: 'science', grade }).places
        .puerto_rico;
    expect(place('6')).toEqual({ subject: 'science', grade: '6' });
    expect(place('8')).toEqual({ subject: 'science', grade: 'intermediate' });
    expect(place('10')).toEqual({ subject: 'science', grade: 'high' });
  });

  it('has no place without a subject', () => {
    expect(
      focusOnRequest({ standardsList: 'puerto_rico', subject: null, grade: '3' }).places,
    ).toEqual({});
  });

  it('opens a saved plan on the subject and grade of the codes it holds', () => {
    expect(focusOnCodes(['3.AO.PC.6', '3.LL.ICD.2', '3.LL.TE.5'], null)).toEqual({
      list: 'puerto_rico',
      grade: null,
      places: { puerto_rico: { subject: 'spanish', grade: '3' } },
    });
    expect(focusOnCodes(['CCSS.Math.Content.4.NF.A.1'], null)).toEqual({
      list: 'common_core',
      grade: null,
      places: { common_core: { subject: 'math', grade: '4' } },
    });
  });

  it('follows most of the codes when they differ', () => {
    const codes = ['4.N.1.1', '3.LL.ICD.2', '3.LL.TE.5'];
    expect(focusOnCodes(codes, null).places.puerto_rico).toEqual({
      subject: 'spanish',
      grade: '3',
    });
  });

  it('prefers the class’s grade for a code that several grades share', () => {
    // ES.N.1 is a high school math code for grades 9 and 12.
    expect(focusOnCodes(['ES.N.1'], '12').places.puerto_rico).toEqual({
      subject: 'math',
      grade: '12',
    });
    expect(focusOnCodes(['ES.N.1'], null).places.puerto_rico?.grade).toBe('9');
    expect(focusOnCodes(['ES.N.1'], '4').places.puerto_rico?.grade).toBe('9');
  });

  it('has no list or place for a plan without official codes', () => {
    const none = { list: null, grade: null, places: {} };
    expect(focusOnCodes([], null)).toEqual(none);
    expect(focusOnCodes(['TX.4.4'], null)).toEqual(none);
  });
});
