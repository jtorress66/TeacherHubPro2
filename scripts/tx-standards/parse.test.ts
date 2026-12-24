import { describe, expect, it } from 'vitest';
import { linesOf, parseChapter, type PageText, type TextPiece } from './parse.ts';

const piece = (x: number, y: number, text: string, size = 9.96): TextPiece => ({
  x,
  y,
  size,
  text,
  width: text.length * 4,
});

/** A page from rows of [x, text]: each row one line lower, as the rulebook sets it. */
const page = (...rows: readonly (readonly [number, string][])[]): PageText =>
  rows.flatMap((row, index) => row.map(([x, text]) => piece(x, 700 - index * 12, text)));

const course = { section: '111.4', subject: 'math', place: '2' } as const;

const opening = [
  [[72, '§111.4. Grade 2, Adopted 2012.']],
  [
    [72, '(a)'],
    [108, 'Introduction.'],
  ],
  [
    [108, '(1)'],
    [144, 'Statements that contain the word "including" must be mastered.'],
  ],
  [
    [144, '(A)'],
    [180, 'Students develop an understanding.'],
  ],
  [
    [72, '(b)'],
    [108, 'Knowledge and skills.'],
  ],
] as [number, string][][];

const chapter = (...rows: [number, string][][]) =>
  parseChapter([page(...opening, ...rows)], 'Math', [course]);

describe('linesOf', () => {
  it('reads a page top to bottom and left to right, without its header and footer', () => {
    const lines = linesOf([
      piece(72, 740.5, 'Elementary'),
      piece(144, 688, 'represent numbers.'),
      piece(108, 700, '(2)'),
      piece(144, 700, 'Number and operations.'),
      piece(72, 38.4, 'Page 4'),
    ]);

    expect(lines).toEqual([
      { x: 108, text: '(2) Number and operations.' },
      { x: 144, text: 'represent numbers.' },
    ]);
  });

  it('writes raised and lowered characters as real ones', () => {
    let x = 180;
    const row =
      'f(x) = a(x - h)|^2| + k and ab|^x|, the n|^th |term, f|^-1|(x), log|_b|(x) and |^3|√|x-intercept'
        .split('|')
        .map((text) => {
          const raise = text.startsWith('^') ? 3.5 : text.startsWith('_') ? -1 : 0;
          const next =
            raise === 0 ? piece(x, 670.6, text) : piece(x, 670.6 + raise, text.slice(1), 6.48);
          x += next.width;
          return next;
        });
    const raised = linesOf(row);

    expect(raised[0]?.text).toBe(
      'f(x) = a(x - h)² + k and abˣ, the nth term, f⁻¹(x), log_b(x) and ³√x-intercept',
    );
  });
});

describe('parseChapter', () => {
  it('names the subject, grade, statement and expectation in each code', () => {
    const { standards } = chapter(
      [
        [108, '(2)'],
        [144, 'Number and operations. The student applies process standards to'],
      ],
      [[144, 'represent whole numbers. The student is expected to:']],
      [
        [144, '(A)'],
        [180, 'use models to compose numbers up to 1,200 in'],
      ],
      [[180, 'more than one way;']],
      [
        [144, '(B)'],
        [180, 'use expanded forms; and'],
      ],
      [
        [144, '(C)'],
        [180, 'compare whole numbers.'],
      ],
    );

    expect(standards).toEqual([
      {
        code: 'TEKS.Math.2.2.A',
        subject: 'math',
        place: '2',
        strand: 'Number and operations',
        description: 'use models to compose numbers up to 1,200 in more than one way',
      },
      expect.objectContaining({ code: 'TEKS.Math.2.2.B', description: 'use expanded forms' }),
      expect.objectContaining({ code: 'TEKS.Math.2.2.C', description: 'compare whole numbers' }),
    ]);
  });

  it('mends words and signs the page broke apart', () => {
    const { standards } = chapter(
      [
        [108, '(1)'],
        [144, 'Process. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'use a two-'],
      ],
      [[180, 'digit number, first-']],
      [[180, 'and third-person texts, f(x)=logb (x), slope (y2 - y1)/ (x2 - x1);']],
    );
    expect(standards[0]?.description).toBe(
      'use a two-digit number, first- and third-person texts, f(x)=log_b(x), slope (y₂ - y₁)/(x₂ - x₁)',
    );
  });

  it('reads a function’s (x) at the start of a line as text, not as part ten', () => {
    const { standards, problems } = chapter(
      [
        [108, '(1)'],
        [144, 'Process. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'graph f'],
      ],
      [[180, '(x) where b is 2.']],
    );
    expect(standards.map((s) => [s.code, s.description])).toEqual([
      ['TEKS.Math.2.1.A', 'graph f (x) where b is 2'],
    ]);
    expect(problems).toEqual([]);
  });

  it('leaves out the introduction, whose numbers look like codes', () => {
    const { standards } = chapter(
      [
        [108, '(1)'],
        [144, 'Process. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'solve problems.'],
      ],
    );
    expect(standards.map((s) => s.description)).toEqual(['solve problems']);
  });

  it('gives an expectation with parts its whole text, and each part its own code', () => {
    const { standards } = chapter(
      [
        [108, '(2)'],
        [144, 'Reading. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'demonstrate phonological awareness by:'],
      ],
      [
        [180, '(i)'],
        [216, 'producing rhyming words; and'],
      ],
      [
        [180, '(ii)'],
        [216, 'blending syllables.'],
      ],
    );

    expect(standards.map((s) => [s.code, s.description])).toEqual([
      [
        'TEKS.Math.2.2.A',
        'demonstrate phonological awareness by: (i) producing rhyming words; and (ii) blending syllables',
      ],
      ['TEKS.Math.2.2.A.i', 'demonstrate phonological awareness by producing rhyming words'],
      ['TEKS.Math.2.2.A.ii', 'demonstrate phonological awareness by blending syllables'],
    ]);
  });

  it('keeps a statement without expectations as one code', () => {
    const { standards } = chapter(
      [
        [108, '(4)'],
        [144, 'Self-sustained reading. The student is expected to self-select text and'],
      ],
      [[144, 'interact independently with text.']],
    );
    expect(standards).toEqual([
      expect.objectContaining({
        code: 'TEKS.Math.2.4',
        strand: 'Self-sustained reading',
        description:
          'The student is expected to self-select text and interact independently with text',
      }),
    ]);
  });

  it.each(['Source:', 'Statutory Authority:'])('stops at a section’s “%s” note', (ending) => {
    const { standards } = chapter(
      [
        [108, '(1)'],
        [144, 'Process. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'solve problems.'],
      ],
      [[72, `${ending} The provisions of this §111.4 adopted to be effective September 10, 2012.`]],
      [[72, '§111.46. Discrete Mathematics.']],
      [
        [72, '(b)'],
        [108, 'Knowledge and skills.'],
      ],
      [
        [108, '(1)'],
        [144, 'Graphs. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'draw graphs.'],
      ],
    );
    expect(standards.map((s) => s.code)).toEqual(['TEKS.Math.2.1.A']);
  });

  it('keeps an abbreviation’s last period', () => {
    const { standards } = chapter(
      [
        [108, '(1)'],
        [144, 'History. The student is expected to:'],
      ],
      [
        [144, '(A)'],
        [180, 'name symbols of the U.S.'],
      ],
    );
    expect(standards[0]?.description).toBe('name symbols of the U.S.');
  });

  it('reports numbers out of order, and a section it cannot find', () => {
    const { problems } = parseChapter(
      [
        page(
          ...opening,
          [
            [108, '(1)'],
            [144, 'Process. The student is expected to:'],
          ],
          [
            [144, '(A)'],
            [180, 'solve;'],
          ],
          [
            [144, '(C)'],
            [180, 'explain.'],
          ],
        ),
      ],
      'Math',
      [course, { ...course, section: '111.99' }],
    );
    expect(problems).toEqual(['TEKS.Math.2.1.C comes after TEKS.Math.2.1.A', '§111.99 not found']);
  });
});
