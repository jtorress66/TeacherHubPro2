import { readFileSync } from 'node:fs';
import { unzip } from './unzip.ts';
import type { SheetRows } from './washington.ts';

const signs: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

const plain = (xml: string) =>
  xml
    .replaceAll('_x000D_', '')
    .replace(/&#(\d+);/gu, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/gu, (all, name: string) => signs[name] ?? all);

const textsIn = (xml: string) =>
  plain([...xml.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/gu)].map(([, t]) => t ?? '').join(''));

const open = (path: string) => unzip(readFileSync(path));

const columnOf = (letters: string) =>
  Array.from(letters).reduce((sum, ch) => sum * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** A sheet's rows as text, each cell in its own column. */
function rowsIn(xml: string, shared: readonly string[]): SheetRows {
  return [...xml.matchAll(/<row [^>]*?(?:\/>|>(.*?)<\/row>)/gsu)].map(([, cells = '']) => {
    const row: string[] = [];
    const found = cells.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gsu);
    for (const [, letters = '', attributes = '', body = ''] of found) {
      const value = /<v>([^<]*)<\/v>/u.exec(body)?.[1] ?? '';
      const at = columnOf(letters);
      while (row.length < at) row.push('');
      if (attributes.includes('t="s"')) row.push(shared[Number(value)] ?? '');
      else row.push(attributes.includes('t="inlineStr"') ? textsIn(body) : plain(value));
    }
    return row;
  });
}

/** A workbook's sheets, read by name. */
export function sheetsOf(path: string): (name: string) => SheetRows {
  const file = open(path);
  const items = file('xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gsu);
  const shared = [...items].map(([, item = '']) => textsIn(item));
  const sheets = [...file('xl/workbook.xml').matchAll(/<sheet [^>]*>/gu)];
  const targets = [...file('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*>/gu)];
  return (name) => {
    const [sheet = ''] = sheets.find(([tag]) => plain(tag).includes(`name="${name}"`)) ?? [];
    const id = /r:id="([^"]+)"/u.exec(sheet)?.[1] ?? '';
    const [target = ''] = targets.find(([tag]) => tag.includes(`Id="${id}"`)) ?? [];
    const place = /Target="\/?(?:xl\/)?([^"]+)"/u.exec(target)?.[1];
    if (place === undefined) throw new Error(`No sheet "${name}" in ${path}`);
    return rowsIn(file(`xl/${place}`), shared);
  };
}

/** A Word document's paragraphs, those in its tables included. */
export function paragraphsOf(path: string): string[] {
  const xml = open(path)('word/document.xml');
  return [...xml.matchAll(/<w:p[ >].*?<\/w:p>/gsu)].map(([paragraph]) => {
    const pieces = paragraph.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(?:tab|br)\/>/gu);
    return plain([...pieces].map(([, t]) => t ?? ' ').join(''));
  });
}
