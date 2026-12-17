/** The part of a suggestion row the panel decides on. */
interface Row {
  readonly focus: unknown;
  readonly current: unknown;
}

/** A student with a suggestion and no draft or assigned path for it starts ticked. */
export const startsTicked = (row: Row): boolean => row.focus !== null && row.current === null;

export const readySkillPaths = (rows: readonly Row[]): number => rows.filter(startsTicked).length;
