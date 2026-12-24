/**
 * Formulas the Mathematics PDF's text layer flattens: a stacked fraction comes out as "1 2", an
 * exponent as "x2". Each is written here as the 2022 document prints it (every one was read on its
 * page), by code: what the text layer gives, with plain letters, and what it says.
 */
const formulas: Readonly<Record<string, readonly (readonly [flat: string, printed: string])[]>> = {
  'K.N.4.1': [['1 2 .', '1/2.']],
  '1.N.4.1': [['( 1 2 , 1 4 , entre', '(1/2, 1/4, entre']],
  '2.N.3': [
    ['fracción n d se', 'fracción n/d se'],
    ['forma 1 d .', 'forma 1/d.'],
  ],
  '3.N.2.2': [['1 2 = 2 4 ; 4 6 = 2 3 )', '1/2 = 2/4; 4/6 = 2/3)']],
  '4.N.1.11': [['1 2 = 0.5, 1 4 = 0.25, 3 4 = 0.75', '1/2 = 0.5, 1/4 = 0.25, 3/4 = 0.75']],
  '4.N.1.12': [
    ['( 10 = 30 100 ; 3 10 + 4 100 = 34 100 )', '(3/10 = 30/100; 3/10 + 4/100 = 34/100)'],
  ],
  '4.N.3.4': [['3 8 = 1 8 + 1 8 + 1 8 = 1 8 + 2 8 )', '3/8 = 1/8 + 1/8 + 1/8 = 1/8 + 2/8)']],
  '5.N.1.5': [['y 1 10 del', 'y 1/10 del']],
  '5.N.1.8': [['7 x 103 + 4 x 102 + 5 x 10 1 + 2 x 100', '7 x 10³ + 4 x 10² + 5 x 10¹ + 2 x 10⁰']],
  '5.N.2.2': [['0, 1 2 y 1', '0, 1/2 y 1']],
  '5.N.3.4': [
    ['2 5 + 1 2 = 3 7 , al', '2/5 + 1/2 = 3/7, al'],
    ['3 7 < 1 2 )', '3/7 < 1/2)'],
  ],
  '5.E.10.2': [['(1 2, 1 4, 1 8)', '(1/2, 1/4, 1/8)']],
  '6.N.5.2': [['unitaria a b que', 'unitaria a/b que']],
  '6.N.5.4': [
    [
      '(1 2 = 50%, 1 10 = 10%, 1 5 = 20%, 1 4 = 25% ,',
      '(1/2 = 50%, 1/10 = 10%, 1/5 = 20%, 1/4 = 25%,',
    ],
  ],
  '6.M.11.3': [
    ['(π = C d )', '(π = C/d)'],
    ['(C = 2πr ; A = πr2)', '(C = 2πr; A = πr²)'],
  ],
  '8.N.1.2': [['x2 = p y x3 = p', 'x² = p y x³ = p']],
  '8.N.1.4': [['√2 ,', '√2,']],
  '8.A.5.1': [['z2 × z−5 = z−3 = 1 z3 )', 'z² × z⁻⁵ = z⁻³ = 1/z³)']],
  '8.A.6.4': [['ax2 +', 'ax² +']],
  'ES.N.7.2': [
    [
      'logb(xy) = logbx + logby ; logb (x y) = logbx − logby ; logb xa = alogbx',
      'log_b(xy) = log_b x + log_b y; log_b(x/y) = log_b x − log_b y; log_b xᵃ = a log_b x',
    ],
  ],
  'ES.A.10.4': [['ax2 +', 'ax² +']],
  'ES.A.12.1': [['P(1 + r)n', 'P(1 + r)ⁿ']],
  'ES.A.16.3': [
    ['escribe a(x) b(x) de', 'escribe a(x)/b(x) de'],
    ['q(x) + r(x) b(x) , donde', 'q(x) + r(x)/b(x), donde'],
  ],
  'ES.A.19.1': [
    ['(y = bx; y = a(bx) y', '(y = bˣ; y = a(bˣ) y'],
    [
      'y = −x2; 2y = (−x)2; y = x2; y = ax2; y = x2 + c; y = ax2 + c',
      'y = −x²; 2y = (−x)²; y = x²; y = ax²; y = x² + c; y = ax² + c',
    ],
  ],
  'ES.F.27.1': [
    [
      'y = (1.02)t; y = (0.97)t; y = 1.01(12)t; y = (1.2) t 10 y',
      'y = (1.02)ᵗ; y = (0.97)ᵗ; y = 1.01(12)ᵗ; y = (1.2)^(t/10) y',
    ],
  ],
  'ES.F.32.3': [['ab(ct) = d', 'ab^(ct) = d']],
  'ES.A.11.3': [['x = A−1B', 'x = A⁻¹B']],
  'ES.F.33.5': [['0, π, π 2 , π 3 , π 4 , π 6 y', '0, π, π/2, π/3, π/4, π/6 y']],
  'ES.G.54.1': [['A = 1 2 ab sen(C)', 'A = 1/2 ab sen(C)']],
  'ES.F.26.1': [
    [
      '➢ xn, ➢ 1 x , ➢ ln(x), ➢ loga(x), ➢ ex, ➢ ax y',
      '➢ xⁿ, ➢ 1/x, ➢ ln(x), ➢ log_a(x), ➢ eˣ, ➢ aˣ y',
    ],
  ],
  'ES.G.53.2': [['(−1 + i√3)3 = 8', '(−1 + i√3)³ = 8']],
  'ES.N.5.2': [['C(vx , vy) = (Cvx , Cvy)', 'C(v_x, v_y) = (Cv_x, Cv_y)']],
};

/** The document's italic and bold formula letters (𝑥, 𝟏) as plain ones, which every font has. */
const plainLetters = (text: string): string =>
  text.replace(/[\u{1D400}-\u{1D7FF}]/gu, (letter) => letter.normalize('NFKC'));

/** A description with its formulas as printed. Fails when the text no longer reads as expected. */
export function mendFormulas(code: string, description: string): string {
  let text = plainLetters(description);
  for (const [flat, printed] of formulas[code] ?? []) {
    if (text.includes(printed)) continue;
    if (!text.includes(flat)) throw new Error(`${code}: "${flat}" is not in "${text}"`);
    text = text.replace(flat, printed);
  }
  return text;
}
