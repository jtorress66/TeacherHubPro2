import { standardsBook, type SchoolId, type StandardsBook, type User } from '@thp/domain';
import type { SchoolStandardsRepository } from '@thp/ports';

export interface SchoolBookDeps {
  readonly schoolStandards: SchoolStandardsRepository;
}

/** The standards a school works with: the official lists and its own. Never another school's. */
export const schoolBook = async (
  deps: SchoolBookDeps,
  schoolId: SchoolId,
): Promise<StandardsBook> => standardsBook(await deps.schoolStandards.find(schoolId));

/** The standards the actor's own school works with. */
export class GetStandardsBook {
  constructor(private readonly deps: SchoolBookDeps) {}

  execute(input: { readonly actor: User }): Promise<StandardsBook> {
    return schoolBook(this.deps, input.actor.schoolId);
  }
}
