import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { ConsentPostForm } from '../../../../components/consent-forms.tsx';
import { postedOn } from '../../../../components/school-news.tsx';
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
export default async function ConsentPage(
  props: LocaleParams & { readonly searchParams: Promise<{ deleted?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const list = await getAppContainer().listConsentRequests.execute({ actor: user });
  const { deleted } = await props.searchParams;
  const canPost = list.canPostToSchool || list.classes.length > 0;

  return (
    <section className="stack">
      <h1>{t('consent.pageTitle')}</h1>
      <p>{t('consent.intro')}</p>
      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('consent.deleted')}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="new-consent-heading">
        <h2 id="new-consent-heading">{t('consent.newRequest')}</h2>
        {canPost ? (
          <ConsentPostForm
            locale={locale}
            canPostToSchool={list.canPostToSchool}
            classes={list.classes.map((cls) => ({ id: cls.id, name: cls.name }))}
          />
        ) : (
          <p className="muted">{t('consent.noClasses')}</p>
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
