import type { Metadata } from 'next';
import { mayManageBilling, planCatalog, planIds } from '@thp/domain';
import { createTranslator, type MessageKey } from '@thp/i18n';
import { ManageBillingForm, UpgradeForm } from '../../../../components/forms.tsx';
import { planBadge, planName, planPrice, trialAiLabel } from '../../../../server/plan-display.ts';
import { SampleLocked } from '../../../../components/sample-bar.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('billing.title') };
}

const checkoutMessages: Readonly<Record<string, { key: MessageKey; role: 'status' | 'alert' }>> = {
  success: { key: 'billing.checkoutSuccess', role: 'status' },
  canceled: { key: 'billing.checkoutCanceled', role: 'status' },
  unavailable: { key: 'billing.checkoutUnavailable', role: 'alert' },
};

export default async function BillingPage(
  props: LocaleParams & { readonly searchParams: Promise<{ checkout?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, subscription, access } = await requireUser(locale, { needsAccess: false });
  const { checkout } = await props.searchParams;
  const message = checkout === undefined ? undefined : checkoutMessages[checkout];
  const trialing = subscription?.status === 'trialing';
  const ended = subscription?.status === 'canceled' || subscription?.status === 'expired';
  const paying = subscription?.status === 'active' || subscription?.status === 'past_due';
  // Who pays, or runs the school, may buy a plan or manage the billing of one bought before.
  const payer = subscription !== null && mayManageBilling(user, subscription);
  if ((await getAppContainer().getSampleSchool.execute({ actor: user })) !== null) {
    return (
      <section className="stack">
        <h1>{t('billing.title')}</h1>
        <SampleLocked locale={locale} />
      </section>
    );
  }

  return (
    <section className="stack">
      <h1>{t('billing.title')}</h1>
      {message ? (
        <p role={message.role} className={message.role === 'alert' ? 'alert' : 'notice'}>
          {t(message.key)}
        </p>
      ) : null}
      {access.owner ? (
        <p role="status" className="notice" data-testid="owner-note">
          {t('billing.ownerNote')}
        </p>
      ) : null}
      {trialing && access.hasAccess && !access.owner ? (
        <p>
          {t('billing.onTrial', { days: access.trialDaysLeft ?? 0 })}{' '}
          <span data-testid="trial-ai-left">{trialAiLabel(subscription, access, locale)}</span>.{' '}
          {t('billing.trialAiNote')}
        </p>
      ) : null}
      {trialing && !access.hasAccess ? (
        <p role="alert" className="alert">
          {t('billing.trialEnded')}
        </p>
      ) : null}
      {ended ? (
        <p role="alert" className="alert">
          {t('billing.planCanceled')}
        </p>
      ) : null}
      {paying ? (
        <p data-testid="current-plan">
          {t('billing.currentPlan', { plan: planBadge(subscription, access, locale) })}
        </p>
      ) : null}

      {payer && subscription.externalId !== null ? <ManageBillingForm locale={locale} /> : null}

      {trialing || ended ? (
        <>
          {trialing && access.hasAccess ? (
            <p className="muted">{t('billing.freeDaysKept')}</p>
          ) : null}
          <ul className="plan-grid">
            {planIds.map((planId) => {
              const plan = planCatalog[planId];
              const name = planName(planId, locale);
              return (
                <li key={planId} className="card stack">
                  <h2>{name}</h2>
                  <p>{planPrice(planId, locale)}</p>
                  {plan.unit === 'teacher' ? (
                    <p className="muted">
                      {t('plans.minimumTeachers', { count: plan.minimumSeats })}
                    </p>
                  ) : null}
                  <UpgradeForm
                    locale={locale}
                    planId={planId}
                    planName={name}
                    minimumSeats={plan.unit === 'teacher' ? plan.minimumSeats : null}
                  />
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </section>
  );
}
