import { describe, expect, it } from 'vitest';
import {
  parseContentForm,
  parsePresentationRequestForm,
  parsePresentationStandards,
  parseSlides,
  parseSubPacketForm,
} from './assistant-forms.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('parseContentForm', () => {
  it('reads the request and turns number fields into numbers', () => {
    expect(
      parseContentForm(
        form([
          ['locale', 'es'],
          ['type', 'quiz'],
          ['subject', 'math'],
          ['grade', '4'],
          ['topic', ' Fracciones '],
          ['difficulty', 'easy'],
          ['questionCount', '8'],
          ['durationMinutes', ''],
          ['instructions', ''],
        ]),
      ),
    ).toEqual({
      locale: 'es',
      input: {
        type: 'quiz',
        subject: 'math',
        grade: '4',
        topic: 'Fracciones',
        difficulty: 'easy',
        questionCount: 8,
        language: 'es',
        instructions: null,
        esl: false,
        followCurriculum: false,
      },
    });
  });

  it("follows the school's curriculum when the switch is checked", () => {
    expect(parseContentForm(form([['followCurriculum', 'on']])).input.followCurriculum).toBe(true);
  });

  it('turns on ESL support when the switch is checked', () => {
    expect(parseContentForm(form([['esl', 'on']])).input.esl).toBe(true);
  });

  it('writes in the language chosen for the content, or the page’s language', () => {
    expect(
      parseContentForm(
        form([
          ['locale', 'en'],
          ['language', 'fr'],
        ]),
      ).input.language,
    ).toBe('fr');
    expect(parseContentForm(form([])).input).toMatchObject({ language: 'en', type: '' });
  });
});

describe('parsePresentationRequestForm', () => {
  it('reads the topic, slide count and theme', () => {
    expect(
      parsePresentationRequestForm(
        form([
          ['locale', 'es'],
          ['topic', 'Volcanes'],
          ['subject', 'science'],
          ['grade', '5'],
          ['slideCount', '6'],
          ['theme', 'forest'],
          ['interactive', 'on'],
        ]),
      ),
    ).toEqual({
      locale: 'es',
      input: {
        topic: 'Volcanes',
        subject: 'science',
        grade: '5',
        slideCount: 6,
        theme: 'forest',
        language: 'es',
        interactive: true,
      },
    });
  });

  it('leaves activity slides out when the box is unticked', () => {
    const parsed = parsePresentationRequestForm(
      form([
        ['locale', 'en'],
        ['topic', 'Volcanoes'],
        ['subject', 'science'],
        ['grade', '5'],
      ]),
    );
    expect(parsed.input.interactive).toBe(false);
  });
});

describe('parseSlides', () => {
  it('reads the editor’s slides, keeping only known fields', () => {
    const json = JSON.stringify([
      { layout: 'content', title: 'Roots', bullets: ['a', 'b'], emoji: '🌱', extra: 'x' },
    ]);
    expect(parseSlides(json)).toEqual([
      { layout: 'content', title: 'Roots', bullets: ['a', 'b'], emoji: '🌱' },
    ]);
  });

  it('keeps a slide’s activity, and a cleared one', () => {
    const activity = { kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 1 };
    const json = JSON.stringify([
      { layout: 'content', title: 'Check', activity },
      { layout: 'content', title: 'Plain', activity: null },
    ]);
    expect(parseSlides(json)).toEqual([
      { layout: 'content', title: 'Check', activity },
      { layout: 'content', title: 'Plain', activity: null },
    ]);
    expect(parseSlides('[{"layout":"content","activity":{"prompt":"no kind"}}]')).toBeNull();
  });

  it('returns null for anything that is not a list of slides', () => {
    expect(parseSlides('not json')).toBeNull();
    expect(parseSlides('{"layout":"title"}')).toBeNull();
    expect(parseSlides('[{"title":"no layout"}]')).toBeNull();
    expect(parseSlides('[{"layout":"title","bullets":"no"}]')).toBeNull();
  });
});

describe('parseSubPacketForm', () => {
  it('reads the notes and the accommodations checkbox', () => {
    expect(
      parseSubPacketForm(
        form([
          ['locale', 'es'],
          ['classId', 'class-1'],
          ['mainOfficeExt', 'Ext. 100'],
          ['dailyRoutines', 'Fila a las 8'],
          ['includeAccommodations', 'on'],
        ]),
      ),
    ).toEqual({
      locale: 'es',
      classId: 'class-1',
      details: {
        mainOfficeExt: 'Ext. 100',
        nurseExt: null,
        dailyRoutines: 'Fila a las 8',
        emergencyProcedures: null,
        additionalNotes: null,
        includeAccommodations: true,
      },
    });
    expect(parseSubPacketForm(form([])).details.includeAccommodations).toBe(false);
  });
});

describe('parsePresentationStandards', () => {
  it('reads the ticked classes and the codes however they were separated', () => {
    const data = new FormData();
    data.append('classIds', 'c1');
    data.append('classIds', 'c2');
    data.append('standards', '4.N.1.1, OWN.2;OWN.3\nOWN.4 ,');
    expect(parsePresentationStandards(data)).toEqual({
      classIds: ['c1', 'c2'],
      standards: ['4.N.1.1', 'OWN.2', 'OWN.3', 'OWN.4'],
    });
    expect(parsePresentationStandards(new FormData())).toEqual({ classIds: [], standards: [] });
  });
});
