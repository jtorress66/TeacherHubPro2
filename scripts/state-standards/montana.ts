import type { StateSubject } from '../../packages/domain/src/standards/list-course.ts';
import type { StateRow } from '../../packages/domain/src/standards/state-list.ts';
import { gradesOf, oneLine } from './rows.ts';

/** Montana's standards as its server gives them (the 1EdTech CASE format). */
export interface CasePackage {
  readonly CFItems: readonly {
    readonly identifier: string;
    readonly humanCodingScheme?: string;
    readonly fullStatement: string;
  }[];
  readonly CFAssociations: readonly {
    readonly destinationNodeURI: { readonly identifier: string };
  }[];
}

const pattern = /^[A-Z]+\.(?:[A-Z]+\.)?(K12|K|\d{1,2}(?:-\d{1,2})?)(?:\.\d+)?$/u;

/** The standards themselves: every statement with a grade in its code and nothing under it. */
export function parseMontana(pack: CasePackage, subject: StateSubject): StateRow[] {
  const headings = new Set(pack.CFAssociations.map((a) => a.destinationNodeURI.identifier));
  return pack.CFItems.flatMap((item): StateRow[] => {
    const code = item.humanCodingScheme ?? '';
    const band = pattern.exec(code)?.[1];
    if (band === undefined || headings.has(item.identifier)) return [];
    const text = oneLine(item.fullStatement).replace(/(?:[;,]\s*(?:and|or)?|\.)$/u, '');
    return [[code, subject, gradesOf(band), 'other', text]];
  });
}
