// New Jersey's web pages write formulas in LaTeX; a teacher reads them as plain characters.

const raised: Readonly<Record<string, string>> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
  n: 'ⁿ',
  t: 'ᵗ',
};

const signs: readonly (readonly [RegExp, string])[] = [
  [/\\left\s*\\\|\s*|\s*\\right\s*\\\|/gu, '‖'],
  [/\\left\s*\|\s*|\s*\\right\s*\|/gu, '|'],
  [/\\left\s*\(\s*/gu, '('],
  [/\s*\\right\s*\)/gu, ')'],
  [/\\mathbf\{(\w)\}/gu, '$1'],
  [/\\text\{([^}]*)\}/gu, '$1'],
  [/\^\\circ\s*/gu, '°'],
  [/\\times/gu, '×'],
  [/\\div/gu, '÷'],
  [/\\neq?(?![a-z])/gu, '≠'],
  [/\\geq/gu, '≥'],
  [/\\pm/gu, '±'],
  [/\\pi/gu, 'π'],
  [/\\theta/gu, 'θ'],
  [/\\mid/gu, '|'],
  [/\\square/gu, '□'],
  [/\\(sin|cos|tan)/gu, '$1'],
  [/\\%/gu, '%'],
];

/** A part that needs no brackets of its own: "a(x)", "(n × a)", "23". */
const isSimple = (part: string) => /^(?:-?[\p{L}\d.]+(?:\([^()]*\))?|\([^()]*\))$/u.test(part);
const grouped = (part: string) => (isSimple(part) ? part : `(${part})`);

function power(part: string): string {
  const small = Array.from(part, (ch) => raised[ch] ?? '');
  const letters = part.length > 1 && /[a-z]/u.test(part);
  if (!letters && !small.includes('')) return small.join('');
  return /^\([^()]*\)$/u.test(part) ? `^${part}` : `^(${part})`;
}

function formula(source: string): string {
  // One fraction on the state's page has its first bracket in the wrong place.
  let text = source.replace('\\frac({2}{3})', '(\\frac{2}{3})');
  for (const [from, to] of signs) text = text.replace(from, to);
  for (let before = ''; before !== text;) {
    before = text;
    text = text
      .replace(/\{\{(\w)\}([_^])\{(\w)\}\}/gu, '$1$2{$3}')
      .replace(/_\{(\w)\}/gu, (_, sub: string) => (sub === 'x' ? 'ₓ' : `_${sub}`))
      .replace(
        /(\d?)\\frac\{([^{}]*)\}\{([^{}]*)\}/gu,
        (_, whole: string, top: string, under: string) =>
          `${whole === '' ? '' : `${whole} `}${grouped(top)}/${grouped(under)}`,
      )
      .replace(
        /\\sqrt(\[3\])?\{([^{}]*)\}/gu,
        (_, cube: string | undefined, part: string) =>
          `${cube === undefined ? '√' : '∛'}${/^\w+$/u.test(part) ? part : `(${part})`}`,
      )
      .replace(/\^\{([^{}]*)\}/gu, (_, part: string) => power(part))
      .replace(/\^([\dnt])/gu, (_, part: string) => power(part));
  }
  if (/[\\{}]/u.test(text)) throw new Error(`Cannot write this formula plainly: ${source}`);
  return text.replace(/\s+/gu, ' ').trim();
}

/** Whether what is between two dollar signs is a formula, and not the words after a price. */
const isFormula = (text: string) =>
  !/(?<!=)\b\p{L}{3,}|\.\s/u.test(text.replace(/\\\w+(?:\{[ \w]*\})?/gu, ''));

/** A text with its formulas in plain characters; its prices stay as they are. */
export function plainMath(text: string): string {
  const price = '\uE000';
  let out = '';
  let rest = text.replace(/\\\$/gu, price);
  for (let open = rest.indexOf('$'); open >= 0; open = rest.indexOf('$')) {
    const close = rest.indexOf('$', open + 1);
    const inside = rest.slice(open + 1, close);
    const found = close > open + 1 && isFormula(inside);
    out += rest.slice(0, open) + (found ? formula(inside) : '$');
    rest = rest.slice(found ? close + 1 : open + 1);
  }
  return (out + rest).replaceAll(price, '$');
}
