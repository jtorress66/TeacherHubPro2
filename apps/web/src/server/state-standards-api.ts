import { z } from 'zod';
import {
  stateListIds,
  stateLists,
  standardSubjects,
  type StandardDomain,
  type StateListId,
  type StandardSubject,
} from '@thp/domain';

export interface StateCode {
  readonly code: string;
  readonly description: string;
  /** The plan category the code goes in. */
  readonly domain: StandardDomain;
}

const isList = (value: string): value is StateListId =>
  (stateListIds as readonly string[]).includes(value);
const isSubject = (value: string): value is StandardSubject =>
  (standardSubjects as readonly string[]).includes(value);

const query = z.object({
  list: z.string().refine(isList),
  subject: z.string().refine(isSubject),
  grade: z.string(),
});

/** A state's codes for the plan editor's picker, by grade or course; any other one is refused. */
export function stateCodesFor(
  params: URLSearchParams,
): { readonly status: 200; readonly codes: readonly StateCode[] } | { readonly status: 400 } {
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success) return { status: 400 };
  const { list, subject, grade } = parsed.data;
  if (!stateLists[list].choicesFor(subject).includes(grade)) return { status: 400 };
  const codes = stateLists[list]
    .codesAt(subject, grade)
    .map(({ code, description, domain }) => ({ code, description, domain: domain ?? 'other' }));
  return { status: 200, codes };
}
