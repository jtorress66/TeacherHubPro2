import { describe, expect, it } from 'vitest';
import { parseEnglish, parseMath } from './new-jersey.ts';
import { plainMath } from './plain-math.ts';

describe('plainMath', () => {
  it.each([
    ['$5=2+3$', '5=2+3'],
    ['$\\frac{3}{4}$', '3/4'],
    ['$\\frac{(n \\times a)}{(n \\times b)}$', '(n × a)/(n × b)'],
    ['$\\frac{a(x)}{b(x)}$', 'a(x)/b(x)'],
    ['$\\frac{(ad+bc)}{bd}$', '(ad+bc)/bd'],
    ['$2\\frac{1}{8}=1$', '2 1/8=1'],
    ['$x^2+4$', 'x²+4'],
    ['$3^{-5}$', '3⁻⁵'],
    ['$5^{\\frac{1}{3}}$', '5^(1/3)'],
    ['$ab^{ct}=d$', 'ab^(ct)=d'],
    ['$(1.02)^t$', '(1.02)ᵗ'],
    ['$\\sqrt[3]{54}=3\\sqrt[3]{2}$', '∛54=3∛2'],
    ['$\\sqrt{32{{x}^{2}}}$', '√(32x²)'],
    ['$c({{v}_{x}},{{v}_{y}})$', 'c(vₓ,v_y)'],
    ['$\\left\\| c\\mathbf{v} \\right\\|=\\left| c \\right|\\mathbf{v}$', '‖cv‖=|c|v'],
    ['$-3^\\circ C>-7^\\circ C$', '-3°C>-7°C'],
    ['$P(A \\text{ and } B)$', 'P(A and B)'],
    ['$x \\neq 1$', 'x ≠ 1'],
    ['$V=lwh$ and $V=Bh$', 'V=lwh and V=Bh'],
    ['$5=\\square-3$', '5=□-3'],
    ['costs \\$75 for 15, or \\$5 each', 'costs $75 for 15, or $5 each'],
    ['a $20 bill and a $5 bill', 'a $20 bill and a $5 bill'],
  ])('writes %s as %s', (from, to) => {
    expect(plainMath(from)).toBe(to);
  });

  it('refuses a formula it cannot write', () => {
    expect(() => plainMath('$\\overline{x}$')).toThrow('Cannot write');
  });
});

describe('parseMath', () => {
  const page = `
    <h3 class="sectionTitle h5">Counting (K.CC) <sup><a href="#n">2</a></sup></h3>
    <div><h4>A. Know number names</h4>
    <ol><li>Count to 100. <em class="fas fa-x"></em><span class="sr-only">opportunity.</span></li>
    <li>(<em class="fa-solid fa-plus"></em><span class="sr-only">plus standard</span> ) Write &ldquo;0&rdquo;&ndash;20.</li></ol>
    <h4>B. Count to tell</h4>
    <ol start="4"><li>Understand numbers.
      <ol style="list-style-type: lower-alpha;"><li>Say the names.</li><li>Tell $\\frac{1}{2}$.</li></ol></li>
    <li>Count to answer <math><mn>120</mn> <mo>\u2062</mo> <mi>&deg;</mi></math>.</li></ol></div>
    <h3 class="sectionTitle h5">Geometry</h3><h4>A. Shapes</h4><ol><li>Name shapes.</li></ol>
    <h3 class="other">Notes</h3><ol><li>Not a standard.</li></ol>`;

  it('numbers the standards as the state does: domain, cluster, number and letter', () => {
    expect(parseMath(page, 'K')).toEqual([
      ['K.CC.A.1', 'math', 'K', 'other', 'Count to 100.'],
      ['K.CC.A.2', 'math', 'K', 'other', '(+) Write “0”–20.'],
      ['K.CC.B.4', 'math', 'K', 'other', 'Understand numbers. a. Say the names. b. Tell 1/2.'],
      ['K.CC.B.4.a', 'math', 'K', 'other', 'Say the names.'],
      ['K.CC.B.4.b', 'math', 'K', 'other', 'Tell 1/2.'],
      ['K.CC.B.5', 'math', 'K', 'other', 'Count to answer 120°.'],
      ['K.G.A.1', 'math', 'K', 'other', 'Name shapes.'],
    ]);
  });
});

describe('parseEnglish', () => {
  it('reads each code, its lettered parts and its plan category', () => {
    const page = `<h3>Language</h3><h5>Spelling</h5>
      <p>L.WF.9&ndash;10.2 Demonstrate spelling by:</p>
      <ol style="list-style-type: upper-alpha;"><li>Writing words.</li><li>Trying.</li></ol>
      <p>L.KL.9&ndash;10.2. Use language.</p><p>Not a standard.</p><ol><li>Nothing.</li></ol>
      <p>RL.PP. 9&ndash;10.5. Determine a lens.</p>
      <p>SL.PE.9&ndash;10.1. Take part.</p>`;
    const spelling = ['ela', '9 10', 'foundational_skills'] as const;
    expect(parseEnglish(page)).toEqual([
      ['L.WF.9-10.2', ...spelling, 'Demonstrate spelling by: A. Writing words. B. Trying.'],
      ['L.WF.9-10.2.A', ...spelling, 'Demonstrate spelling by: Writing words.'],
      ['L.WF.9-10.2.B', ...spelling, 'Demonstrate spelling by: Trying.'],
      ['L.KL.9-10.2', 'ela', '9 10', 'language', 'Use language.'],
      ['RL.PP.9-10.5', 'ela', '9 10', 'reading', 'Determine a lens.'],
      ['SL.PE.9-10.1', 'ela', '9 10', 'listening_speaking', 'Take part.'],
    ]);
  });
});
