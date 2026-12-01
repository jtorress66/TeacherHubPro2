import { ok, type Result } from './result.ts';
import { invalid, type ValidationError } from './validation.ts';

/** Digits, spaces, +, -, dots and brackets; between 7 and 30 characters. Blank is null. */
export function parsePhone(
  field: string,
  value: string,
  required: boolean,
): Result<string | null, ValidationError> {
  const text = value.trim();
  if (text === '') return required ? invalid(field, 'required') : ok(null);
  return /^[\d\s+().-]{7,30}$/u.test(text) ? ok(text) : invalid(field, 'invalid_format');
}
