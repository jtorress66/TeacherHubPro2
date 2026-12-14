import {
  questionTypeOf,
  type ContentKind,
  type GameContent,
  type GameQuestionType,
  type ItemOf,
  type QuestionItem,
} from '@thp/domain';

// Teachers type a game's content as one item per line; each kind has its own simple format.

interface LineFormat<K extends ContentKind> {
  readonly read: (line: string) => ItemOf<K>;
  readonly write: (item: ItemOf<K>) => string;
}

const parts = (line: string, separator: string): string[] =>
  line.split(separator).map((part) => part.trim());

/** Splits at the first separator only, so the rest may contain it. */
function splitOnce(line: string, separator: string): [string, string] {
  const at = line.indexOf(separator);
  return at === -1 ? [line.trim(), ''] : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
}

const correctMark = '*';

const truthWords = new Set([
  'true',
  't',
  'yes',
  'y',
  'verdadero',
  'v',
  'sí',
  'si',
  'vrai',
  'oui',
  'wahr',
  'ja',
  'verdadeiro',
  'sim',
  'vero',
  'vera',
  'certo',
  '对',
  '是',
  '正确',
]);

// Question types by the mark on their answers: *right option (choice), =accepted answer
// (typed), ~right number with lowest..highest and ±margin (slider), ?choice (poll).
const typedMark = '=';
const sliderMark = '~';
const pollMark = '?';

const unmarked = (text: string, mark: string) => text.slice(mark.length).trim();

/** A number as typed, accepting a decimal comma; NaN when there is none, for the checks. */
const numberIn = (text: string | undefined): number =>
  text === undefined || text.trim() === '' ? Number.NaN : Number(text.trim().replace(',', '.'));

function readSlider(prompt: string, marked: readonly string[]): QuestionItem {
  const find = (pattern: RegExp) => marked.map((m) => pattern.exec(m)).find((m) => m !== null);
  const range = find(/^(-?[\d.,]+)\s*\.\.\s*(-?[\d.,]+)$/u);
  const margin = find(/^±\s*([\d.,]+)$/u);
  const step = find(/^step\s+([\d.,]+)$/iu);
  return {
    type: 'slider',
    prompt,
    min: numberIn(range?.[1]),
    max: numberIn(range?.[2]),
    step: step === undefined ? 1 : numberIn(step[1]),
    answer: numberIn(unmarked(marked.find((m) => m.startsWith(sliderMark)) ?? '', sliderMark)),
    margin: margin === undefined ? 0 : numberIn(margin[1]),
  };
}

function readQuestion(line: string): QuestionItem {
  const [prompt = '', ...marked] = parts(line, '|');
  const all = (mark: string) => marked.length > 0 && marked.every((m) => m.startsWith(mark));
  if (marked.some((m) => m.startsWith(sliderMark))) return readSlider(prompt, marked);
  if (all(typedMark)) {
    return { type: 'typed', prompt, accepted: marked.map((m) => unmarked(m, typedMark)) };
  }
  if (all(pollMark)) {
    return { type: 'poll', prompt, options: marked.map((m) => unmarked(m, pollMark)) };
  }
  const options = marked.map((option) => option.replace(/^\*\s*/u, ''));
  return { prompt, options, answer: marked.findIndex((o) => o.startsWith(correctMark)) };
}

/** How each question type is written as a line. A new type is a new entry. */
const questionWriters: {
  readonly [T in GameQuestionType]: (item: Extract<QuestionItem, { type?: T }>) => string[];
} = {
  choice: (item) => item.options.map((o, i) => (i === item.answer ? `${correctMark}${o}` : o)),
  typed: (item) => item.accepted.map((answer) => `${typedMark}${answer}`),
  slider: (item) => [
    `${sliderMark}${String(item.answer)}`,
    `${String(item.min)}..${String(item.max)}`,
    `±${String(item.margin)}`,
    ...(item.step === 1 ? [] : [`step ${String(item.step)}`]),
  ],
  poll: (item) => item.options.map((option) => `${pollMark}${option}`),
};

const questions: LineFormat<'questions'> = {
  read: readQuestion,
  write: (item) => {
    const write = questionWriters[questionTypeOf(item)] as (item: QuestionItem) => string[];
    return [item.prompt, ...write(item)].join(' | ');
  },
};

const statements: LineFormat<'statements'> = {
  read(line) {
    const [statement, truth] = splitOnce(line, '|');
    return { statement, isTrue: truthWords.has(truth.toLocaleLowerCase()) };
  },
  write: (item) => `${item.statement} | ${item.isTrue ? 'true' : 'false'}`,
};

const sentences: LineFormat<'sentences'> = {
  read(line) {
    const [text, answer] = splitOnce(line, '|');
    return { text, answer };
  },
  write: (item) => `${item.text} | ${item.answer}`,
};

const pairs: LineFormat<'pairs'> = {
  read(line) {
    const [term, definition] = splitOnce(line, '=');
    return { term, definition };
  },
  write: (item) => `${item.term} = ${item.definition}`,
};

const steps: LineFormat<'steps'> = {
  read: (line) => line.trim(),
  write: (item) => item,
};

const groups: LineFormat<'groups'> = {
  read(line) {
    const [name, members] = splitOnce(line, ':');
    return { name, members: parts(members, ',').filter((member) => member !== '') };
  },
  write: (item) => `${item.name}: ${item.members.join(', ')}`,
};

const formats: { readonly [K in ContentKind]: LineFormat<K> } = {
  questions,
  statements,
  sentences,
  pairs,
  steps,
  groups,
};

function readAll<K extends ContentKind>(
  kind: K,
  lines: readonly string[],
): { readonly kind: K; readonly items: readonly ItemOf<K>[] } {
  const format: LineFormat<K> = formats[kind];
  return { kind, items: lines.map(format.read) };
}

/** The content typed in the editor; the domain's checks report anything wrong per item. */
export function parseContentText(kind: ContentKind, text: string): GameContent {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return readAll(kind, lines) as GameContent;
}

function writeAll<K extends ContentKind>(kind: K, items: readonly ItemOf<K>[]): string {
  const format: LineFormat<K> = formats[kind];
  return items.map(format.write).join('\n');
}

/** The content as editor text. */
export const contentText = (content: GameContent): string =>
  writeAll(content.kind, content.items as readonly ItemOf<ContentKind>[]);
