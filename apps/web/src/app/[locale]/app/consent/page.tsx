import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { ConsentPostForm, ConsentRulesForm } from '../../../../components/consent-forms.tsx';
import { postedOn } from '../../../../components/school-news.tsx';
import { CreateClassStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { formatDate } from '../../../../server/lesson-plan-display.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { deleteConsentAction } from '../../../_lib/consent-actions.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('consent.pageTitle') };
}

/**
 * Family consent: yes-or-no questions for families, from whoever runs the school (to everyone)
 * or a teacher (to their class). Families answer in their portal by typing their name.
 */
const templates = ['data_consent', 'ai_use'] as const;
type Template = (typeof templates)[number];
const isTemplate = (value: string | undefined): value is Template =>
  (templates as readonly (string | undefined)[]).includes(value);

export default async function ConsentPage(
  props: LocaleParams & {
    readonly searchParams: Promise<{ deleted?: string; template?: string }>;
  },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const list = await getAppContainer().listConsentRequests.execute({ actor: user });
  const { deleted, template } = await props.searchParams;
  const canPost = list.canPostToSchool || list.classes.length > 0;
  const start = isTemplate(template)
    ? {
        kind: template,
        title: t(`consent.template_${template}_title`),
        details: t(`consent.template_${template}_details`),
      }
    : undefined;

  return (
    <section className="stack">
      <h1>{t('consent.pageTitle')}</h1>
      <p>{t('consent.intro')}</p>
      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('consent.deleted')}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="consent-rules-heading">
        <h2 id="consent-rules-heading">{t('consent.rulesHeading')}</h2>
        {list.canSetRules ? (
          <>
            <p className="hint">{t('consent.rulesIntro')}</p>
            <ConsentRulesForm locale={locale} rules={list.rules} />
          </>
        ) : (
          <ul className="list" data-testid="consent-rules">
            <li>
              {list.rules.studentLinks ? t('consent.rulesLinksOn') : t('consent.rulesLinksOff')}
            </li>
            <li>{t('consent.rulesAiNow', { rule: t(`consent.rulesAi_${list.rules.aiUse}`) })}</li>
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="new-consent-heading">
        <h2 id="new-consent-heading">{t('consent.newRequest')}</h2>
        {canPost ? (
          <p className="actions" aria-label={t('consent.templateHeading')}>
            <span>{t('consent.templateHeading')}:</span>
            {templates.map((name) => (
              <Link
                key={name}
                className="button secondary"
                href={`/${locale}/app/consent?template=${name}#new-consent-heading`}
              >
                {t(`consent.template_${name}`)}
              </Link>
            ))}
          </p>
        ) : null}
        {start === undefined ? null : <p className="hint">{t('consent.templateHint')}</p>}
        {canPost ? (
          <ConsentPostForm
            key={template ?? 'blank'}
            locale={locale}
            canPostToSchool={list.canPostToSchool}
            classes={list.classes.map((cls) => ({ id: cls.id, name: cls.name }))}
            {...(start === undefined ? {} : { template: start })}
          />
        ) : (
          <CreateClassStep locale={locale} text={t('consent.noClasses')} />
        )}
      </section>

      <section className="stack" aria-labelledby="consents-heading">
        <h2 id="consents-heading">{t('consent.listHeading')}</h2>
        {list.requests.length === 0 ? (
          <p className="muted">{t('consent.noRequests')}</p>
        ) : (
          <ul className="list" aria-label={t('consent.listHeading')}>
            {list.requests.map(({ request, className, canRemove, counts }) => (
              <li key={request.id} data-testid="consent-request">
                <strong>{request.title}</strong>{' '}
                <span className="badge">{className ?? t('consent.forSchool')}</span>{' '}
                <span className="badge">{t(`consent.badge_${request.kind}`)}</span>
                <br />
                <span data-testid="consent-counts">{t('consent.counts', counts)}</span>
                <br />
                <span className="hint">
                  {postedOn(request, locale)}
                  {request.dueDate === null
                    ? null
                    : ` · ${t('consent.dueOn', { date: formatDate(request.dueDate, locale) })}`}
                </span>
                <p className="actions">
                  <Link
                    className="button secondary"
                    href={`/${locale}/app/consent/${request.id}`}
                    aria-label={t('consent.openLabel', { title: request.title })}
                  >
                    {t('consent.open')}
                  </Link>
                  {canRemove ? (
                    <form action={deleteConsentAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="requestId" value={request.id} />
                      <button
                        type="submit"
                        className="button secondary"
                        aria-label={t('consent.deleteLabel', { title: request.title })}
                      >
                        {t('consent.delete')}
                      </button>
                    </form>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
