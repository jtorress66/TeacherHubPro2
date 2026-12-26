/** Whether a refused form has a mistake in one of these fields. */
export const hasErrorIn = (
  errors: Readonly<Record<string, string | undefined>> | undefined,
  fields: readonly string[],
): boolean => fields.some((field) => (errors?.[field] ?? '') !== '');
