/**
 * Words the PDFs' text layer breaks in two ("lectu ra"), found by comparing every pair of words
 * with the rest of the documents and read one by one. Real pairs ("cuál es", "por ciento") are
 * not here.
 */
const brokenWords = [
  'lectu ra',
  'autocorrecc ión',
  'au tocorrección',
  'utiliza ndo',
  'utiliza r',
  'utili za',
  'clave s',
  'influye n',
  'pa labra',
  'diálo go',
  'inclu yendo',
  'inclu sive',
  'inclu so',
  'inclu ida',
  'inclu idas',
  'inclu ido',
  'inclu idos',
  'dicció n',
  'po emas',
  'p oesías',
  'h acer',
  'ca usa',
  'explicac iones',
  'ciencia s',
  'aprop iado',
  'establec e',
  'varied ad',
  'ademá s',
  'acad émicas',
  'com pletar',
  'detall es',
  'detalle s',
  'identific a',
  'socia les',
  'oral mente',
  're troalimentación',
  'cultu rales',
  'signi ficado',
  'conte xtos',
  'conno tativos',
  't raza',
  'té cnicos',
  'c ómo',
  'amp lia',
  'maestro s',
  'relac iones',
  'inf ormación',
  'investigació n',
  'irracional es',
  'bidimensional es',
  'digital es',
  'cinc o',
  'material es',
] as const;

const broken = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${brokenWords.join('|')})(?![\\p{L}\\p{N}])`,
  'gu',
);

/** The text with its broken words whole again. */
export const mendWords = (text: string): string =>
  text.replace(broken, (pair) => pair.replace(' ', ''));
