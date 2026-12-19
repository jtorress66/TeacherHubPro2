import type { UseCaseError } from '@thp/application';
import type { ImpactInput } from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { formErrors } from './error-messages.ts';

type Query = Readonly<Record<string, string | string[] | undefined>>;

const one = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : (value?.[0] ?? '');

const many = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : typeof value === 'string' ? [value] : [...value];

/** The report being chosen, from the preview form's link; null until the form was sent. */
export function impactQuery(query: Query): ImpactInput | null {
  if (query.from === undefined && query.to === undefined) return null;
  return {
    title: one(query.title),
    from: one(query.from),
    to: one(query.to),
    classIds: many(query.classIds),
  };
}

/** Period rules said in the report's own words rather than the general message. */
export function impactErrorKey(error: UseCaseError): MessageKey | null {
  if (!('field' in error)) return null;
  if (error.field === 'from' && error.code === 'not_allowed') return 'skills.impactErrorStart';
  if (error.field === 'to' && error.code === 'not_allowed') return 'skills.impactErrorEnd';
  if (error.field === 'to' && (error.code === 'too_short' || error.code === 'too_long')) {
    return 'skills.impactErrorLength';
  }
  return null;
}

export const impactShareUrl = (appUrl: string, locale: Locale, token: string): string =>
  `${appUrl}/${locale}/impact/${token}`;

/** A refused preview's messages by field, the period rules in their own words. */
export function impactFormErrors(error: UseCaseError, locale: Locale): Record<string, string> {
  const key = impactErrorKey(error);
  if (key === null || !('field' in error)) return formErrors(error, locale);
  return { [error.field]: createTranslator(locale)(key) };
}
