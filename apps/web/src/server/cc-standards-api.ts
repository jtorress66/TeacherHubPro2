import { z } from 'zod';
import { isGradeLevel, standardsFor, standardSubjects, type StandardSubject } from '@thp/domain';

export interface CcCode {
  readonly code: string;
  readonly description: string;
}

const isSubject = (value: string): value is StandardSubject =>
  (standardSubjects as readonly string[]).includes(value);

const query = z.object({
  subject: z.string().refine(isSubject),
  grade: z.string().refine(isGradeLevel),
});

/** The US Common Core codes for the plan editor's picker; a bad subject or grade is refused. */
export function ccCodesFor(
  params: URLSearchParams,
): { readonly status: 200; readonly codes: readonly CcCode[] } | { readonly status: 400 } {
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success) return { status: 400 };
  const { subject, grade } = parsed.data;
  const codes = standardsFor(subject, grade).map(({ code, description }) => ({
    code,
    description,
  }));
  return { status: 200, codes };
}
