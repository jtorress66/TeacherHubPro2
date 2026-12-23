import type { Locale } from '@thp/i18n';

/** Language classes are planned in the language they teach. */
const classLanguages: Readonly<Record<string, Locale>> = { spanish: 'es', ela: 'en' };

/** The language a plan's draft form starts on; the teacher can choose any other. */
export const draftLanguage = (
  plan: { readonly kind: string; readonly subject: string },
  pageLanguage: Locale,
): Locale =>
  plan.kind === 'weekly' ? (classLanguages[plan.subject] ?? pageLanguage) : pageLanguage;
