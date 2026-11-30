'use server';

import { redirect } from 'next/navigation';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { sampleText } from '../../server/sample-text.ts';
import { setSampleSessionCookie, signInBrowser, takeSessionCookie } from './auth.ts';
import { callerAddress } from './limits.ts';
import { teacherTimeZone } from './time-zone.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

/** "Try it now": a made-up school in the page's language, signed in until it ends. */
export async function startSampleSchoolAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const app = getAppContainer();
  // Whoever was signed in on this browser is signed out first; a sample is its own account.
  const previous = await takeSessionCookie();
  if (previous !== undefined) await app.logOut.execute(previous);
  const started = await app.startSampleSchool.execute({
    address: await callerAddress(),
    userAgent: (await signInBrowser()).userAgent,
    language: locale,
    schoolName: t('sampleSchool.schoolName'),
    teacherName: t('sampleSchool.teacherName'),
    text: sampleText(locale),
    news: {
      title: t('schoolNews.sampleTitle'),
      body: t('schoolNews.sampleBody'),
      noSchool: t('schoolNews.sampleNoSchool'),
      event: t('schoolNews.sampleEvent'),
      lunch: (['1', '2', '3', '4', '5'] as const).map((n) => t(`lunchMenu.sample${n}`)),
    },
    timeZone: await teacherTimeZone(),
  });
  if (!started.ok) {
    const code = 'code' in started.error ? started.error.code : 'rate_limited';
    redirect(`/${locale}/try?error=${code}`);
  }
  await setSampleSessionCookie(started.value.token, started.value.sample.endsAt);
  redirect(`/${locale}/app`);
}

/** From the sample bar: leaves the sample school and opens sign-up for the free trial. */
export async function leaveSampleSchoolAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const token = await takeSessionCookie();
  if (token !== undefined) await getAppContainer().logOut.execute(token);
  redirect(`/${locale}/signup`);
}
