import type { Metadata } from 'next';
import Link from 'next/link';
import { prepWeekAiTries, sampleAiTries, sampleSchoolHours } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { TimeZoneCookie } from '../../../../components/browser-helpers.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { getAppContainer } from '../../../../container.ts';
import { messageFor } from '../../../../server/error-messages.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { currentUser } from '../../../_lib/auth.ts';
import { startSampleSchoolAction } from '../../../_lib/sample-school-actions.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/try',
    'sampleSchool.metaTitle',
    'sampleSchool.metaDescription',
  );
}

/** The refusals "Open my sample school" can come back with. */
const startErrors = ['rate_limited', 'sample_schools_full'] as const;
type StartError = (typeof startErrors)[number];
const isStartError = (value: unknown): value is StartError =>
  startErrors.some((code) => code === value);

/**
 * "Try it now": what a sample school is and its limits, and the button that opens one. A visitor
 * whose sample school has ended comes back here, told so.
 */
export default async function TryPage(
  props: LocaleParams & { readonly searchParams: Promise<{ ended?: string; error?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const search = await props.searchParams;
  const ended = search.ended === '1';
  const error = isStartError(search.error) ? search.error : null;
  const signedIn = await currentUser();
  const inRealSchool =
    signedIn !== null &&
    (await getAppContainer().getSampleSchool.execute({ actor: signedIn.user })) === null;

  return (
    <MarketingShell locale={locale} path="/try">
      <TimeZoneCookie />
      <section className="m-section m-intro">
        <h1>{t(ended ? 'sampleSchool.endedTitle' : 'sampleSchool.title')}</h1>
        <p className="tagline">{t(ended ? 'sampleSchool.endedText' : 'sampleSchool.intro')}</p>
      </section>
      <section className="m-section m-cta card stack" data-testid="try-sample">
        <ul className="stack try-points">
          <li>{t('sampleSchool.pointHours', { hours: sampleSchoolHours })}</li>
          <li>{t('sampleSchool.pointAi', { tries: sampleAiTries, prep: prepWeekAiTries })}</li>
          <li>{t('sampleSchool.pointOff')}</li>
          <li>
            <strong>{t('sampleSchool.pointPrivate')}</strong>
          </li>
        </ul>
        {error === null ? null : (
          <p role="alert" className="alert">
            {messageFor({ code: error }, locale)}
          </p>
        )}
        {inRealSchool ? <p className="notice">{t('sampleSchool.signedInNote')}</p> : null}
        <form action={startSampleSchoolAction} className="actions try-actions">
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className="button accent large">
            {t('sampleSchool.start')}
          </button>
          <Link href={`/${locale}/signup`} className="button large ghost">
            {t('marketing.nav.startTrial')}
          </Link>
        </form>
      </section>
    </MarketingShell>
  );
}
