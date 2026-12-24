// Only names, so a form in the browser never brings the lists' thousands of codes with it.

/** The states' own lists. A new one adds an id here and an entry in the registry (`stateLists`). */
export const stateListIds = ['texas', 'washington', 'new_jersey', 'montana'] as const;
export type StateListId = (typeof stateListIds)[number];

/** The official lists the app holds. */
export const officialListIds = ['common_core', 'puerto_rico', ...stateListIds] as const;
export type OfficialListId = (typeof officialListIds)[number];

/** Every list a school can work with; `own` is the school's own list, when it added one. */
export const standardsListIds = [...officialListIds, 'own'] as const;
export type StandardsListId = (typeof standardsListIds)[number];

export const defaultStandardsList: StandardsListId = 'common_core';

export const isStandardsListId = (value: string): value is StandardsListId =>
  (standardsListIds as readonly string[]).includes(value);
