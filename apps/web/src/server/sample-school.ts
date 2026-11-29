import { sampleAiTries, sampleAiTriesLeft, sampleHoursLeft, type SampleSchool } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** The sample bar's words: how long the sample school has left and its AI tries. */
export function sampleBar(
  sample: SampleSchool,
  now: Date,
  locale: Locale,
): { readonly ends: string; readonly tries: string } {
  const t = createTranslator(locale);
  const hours = sampleHoursLeft(sample, now);
  return {
    ends: hours <= 1 ? t('sampleSchool.barEndsSoon') : t('sampleSchool.barEnds', { hours }),
    tries: t('sampleSchool.barTries', { left: sampleAiTriesLeft(sample), total: sampleAiTries }),
  };
}

/** How the super admin's school lists tell a visitor's sample school apart. */
export function superAdminSampleLabel(
  sample: SampleSchool,
  locale: Locale,
  timeZone: string,
): string {
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(sample.endsAt);
  return createTranslator(locale)('sampleSchool.superAdmin', {
    date,
    used: Math.min(sample.aiTriesUsed, sampleAiTries),
    total: sampleAiTries,
  });
}
