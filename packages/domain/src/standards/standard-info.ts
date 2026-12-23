import { findInLists, type StandardsListId } from './standards-list.ts';

/** An official list, or a code the teacher typed. */
export type StandardSource = StandardsListId | 'typed';

/** A standard's code, which list it comes from, and its official description when known. */
export interface StandardInfo {
  readonly code: string;
  readonly source: StandardSource;
  readonly description: string | null;
}

/** Looks a code up in the official lists; any other code is the teacher's own. */
export function describeStandard(code: string): StandardInfo {
  const found = findInLists(code);
  return found === null
    ? { code, source: 'typed', description: null }
    : { code, source: found.list, description: found.description };
}
