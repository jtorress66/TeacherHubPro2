import {
  ok,
  maxOwnStandards,
  type AssistantSubject,
  type Result,
  type StandardDomain,
  type StandardRowInput,
} from '@thp/domain';
import { normalizeHeader, readCsvTable, type CsvTableError } from '../shared/csv-table.ts';

type Column = 'code' | 'description' | 'subject' | 'grade' | 'category';
export type StandardsCsvError = CsvTableError<Column>;

/** Header names in the app's languages (compared without case or accents). */
const headers: Readonly<Record<Column, readonly string[]>> = {
  code: ['code', 'codigo', 'standard', 'estandar', 'standard code', 'codice', 'kennung', '代码'],
  description: [
    'description',
    'descripcion',
    'descricao',
    'beschreibung',
    'descrizione',
    'text',
    'texto',
    '描述',
  ],
  subject: ['subject', 'materia', 'asignatura', 'matiere', 'disciplina', 'fach', '学科', '科目'],
  grade: ['grade', 'grades', 'grado', 'grados', 'niveau', 'ano', 'klassenstufe', 'classe', '年级'],
  category: ['category', 'categoria', 'categorie', 'kategorie', '类别'],
};

/** The words schools use for a subject or a category, each with the app's own name for it. */
export interface StandardWords {
  readonly subjects: Readonly<Record<string, AssistantSubject>>;
  readonly categories: Readonly<Record<string, StandardDomain>>;
}

/** Other words for the subjects, beyond their names in the app. */
const subjectWords: Readonly<Record<string, AssistantSubject>> = {
  math: 'math',
  maths: 'math',
  mathematics: 'math',
  matematica: 'math',
  matematicas: 'math',
  ela: 'ela',
  english: 'ela',
  ingles: 'ela',
  'language arts': 'ela',
  'english language arts': 'ela',
  spanish: 'spanish',
  espanol: 'spanish',
  science: 'science',
  ciencia: 'science',
  ciencias: 'science',
  'social studies': 'social_studies',
  'estudios sociales': 'social_studies',
  history: 'social_studies',
  historia: 'social_studies',
  religion: 'religion',
  theology: 'religion',
  'educacion religiosa': 'religion',
  catechism: 'religion',
  catequesis: 'religion',
  health: 'health',
  salud: 'health',
  art: 'art',
  arts: 'art',
  arte: 'art',
  'bellas artes': 'art',
  music: 'music',
  musica: 'music',
  pe: 'physical_education',
  'physical education': 'physical_education',
  'educacion fisica': 'physical_education',
  technology: 'technology',
  tecnologia: 'technology',
  computers: 'technology',
};

const known = <T extends string>(words: Readonly<Record<string, T>>, text: string): string => {
  const word = normalizeHeader(text);
  return Object.hasOwn(words, word) ? (words[word] ?? text) : text;
};

/** The same words, compared the way a row's are. */
const normalized = <T extends string>(words: Readonly<Record<string, T>>) =>
  Object.fromEntries(Object.entries(words).map(([word, name]) => [normalizeHeader(word), name]));

/**
 * Reads a school's standards pasted from a spreadsheet or from a CSV file, with a header row.
 * Only parsing happens here: every row comes back, and the domain says what is wrong with it.
 */
export function parseStandardsCsv(
  text: string,
  words: StandardWords,
): Result<StandardRowInput[], StandardsCsvError> {
  const table = readCsvTable<Column>(text, {
    aliases: headers,
    required: ['code', 'description', 'subject', 'grade'],
    maxRows: maxOwnStandards,
  });
  if (!table.ok) return table;
  const subjects = { ...subjectWords, ...normalized(words.subjects) };
  const categories = normalized(words.categories);
  return ok(
    table.value.map(({ line, values }) => ({
      line,
      ...values,
      subject: known(subjects, values.subject),
      category: known(categories, values.category),
    })),
  );
}
