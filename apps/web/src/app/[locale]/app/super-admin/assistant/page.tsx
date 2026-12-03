import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { BusinessBrief } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { WriteBriefForm } from '../../../../../components/business-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

const dollars = (micros: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(micros / 1_000_000);

function Brief(props: {
  readonly brief: BusinessBrief;
  readonly locale: Locale;
  readonly heading: string;
}) {
  const { brief, locale } = props;
  const t = createTranslator(locale);
  const base = `/${locale}/app/super-admin`;
  const id = `brief-${brief.day}`;
  return (
    <article className="card stack" aria-labelledby={id}>
      <h3 id={id}>{props.heading}</h3>
      {brief.status === 'ready' ? (
        <>
          <p>{brief.summary}</p>
          <h4>{t('businessAssistant.actions')}</h4>
          <ol className="stack">
            {brief.actions.map((action) => {
              const page = t(`businessAssistant.target_${action.target}`);
              return (
                <li key={action.title}>
                  <strong>{action.title}</strong> {action.why}{' '}
                  <Link href={`${base}/${action.target}`}>
                    {t('businessAssistant.open', { page })}
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <p className="muted">{t(`businessAssistant.status_${brief.status}`)}</p>
      )}
      {brief.costMicros > 0 ? (
        <p className="hint">
          {t('businessAssistant.cost', { cost: dollars(brief.costMicros, locale) })}
        </p>
      ) : null}
    </article>
  );
}

/**
 * The business assistant: the morning brief the worker writes from the platform's numbers, the
 * last two weeks of briefs, and what its AI has cost this month against the cap.
 */
export default async function BusinessAssistantPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const page = await getAppContainer().getBusinessAssistant.execute({ actor: user });
  if (!page.ok) notFound();
  const { today, briefs, spentMicros, capCents } = page.value;
  const todays = briefs.find((brief) => brief.day === today);
  const earlier = briefs.filter((brief) => brief.day !== today);

  return (
    <section className="stack">
      <h1>{t('businessAssistant.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('businessAssistant.intro')}</p>
      <p className="notice" data-testid="ai-spend">
        {t('businessAssistant.spend', {
          spent: dollars(spentMicros, locale),
          cap: dollars(capCents * 10_000, locale),
        })}
      </p>
      <section className="stack" aria-labelledby="today-heading">
        <h2 id="today-heading">{`${t('businessAssistant.today')} · ${today}`}</h2>
        {todays === undefined || todays.status === 'failed' ? (
          <WriteBriefForm locale={locale} />
        ) : null}
        {todays === undefined ? (
          <p className="muted">{t('businessAssistant.none')}</p>
        ) : (
          <Brief brief={todays} locale={locale} heading={t('businessAssistant.today')} />
        )}
      </section>
      {earlier.length === 0 ? null : (
        <section className="stack" aria-labelledby="history-heading">
          <h2 id="history-heading">{t('businessAssistant.history')}</h2>
          {earlier.map((brief) => (
            <Brief key={brief.day} brief={brief} locale={locale} heading={brief.day} />
          ))}
        </section>
      )}
    </section>
  );
}
