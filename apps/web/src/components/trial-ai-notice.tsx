import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import { currentUser } from '../app/_lib/auth.ts';
import { trialAiNotice } from '../server/plan-display.ts';

/**
 * With AI tools and their results, while a free trial runs: how many of the trial's AI uses are
 * left, so teachers see it as they use them. Once none are left it points to the plans. Paid
 * plans, the owner and sample schools (which have their own bar) see nothing.
 */
export async function TrialAiNotice({ locale }: { readonly locale: Locale }) {
  const auth = await currentUser();
  if (auth === null) return null;
  const notice = trialAiNotice(auth.subscription, auth.access, locale);
  if (notice === null) return null;
  return (
    <p className="muted no-print" data-testid="trial-ai-notice">
      {notice.text}
      {notice.usedUp ? (
        <>
          {' '}
          <Link href={`/${locale}/app/billing`}>
            {createTranslator(locale)('dashboard.seePlans')}
          </Link>
        </>
      ) : null}
    </p>
  );
}
