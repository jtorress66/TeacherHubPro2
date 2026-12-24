import { officialStandards, type StandardInfo } from './standards-list.ts';

/** What a code says in the official lists; a school's own codes need its book of standards. */
export const describeStandard = (code: string): StandardInfo => officialStandards.describe(code);
