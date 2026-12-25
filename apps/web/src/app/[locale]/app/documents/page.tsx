import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { DocumentPostForm } from '../../../../components/document-forms.tsx';
import { postedOn } from '../../../../components/school-news.tsx';
import { CreateClassStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { deleteDocumentAction } from '../../../_lib/document-actions.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('documents.pageTitle') };
}

/**
 * Documents for families: the school's (from whoever runs it) and each class's (from its
 * teacher). Families download them in their portal and send back the ones asked for.
 */
export default async function DocumentsPage(
  props: LocaleParams & { readonly searchParams: Promise<{ deleted?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const list = await getAppContainer().listSchoolDocuments.execute({ actor: user });
  const { deleted } = await props.searchParams;
  const canPost = list.canPostToSchool || list.classes.length > 0;

  return (
    <section className="stack">
      <h1>{t('documents.pageTitle')}</h1>
      <p>{t('documents.intro')}</p>
      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('documents.deleted')}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="new-document-heading">
        <h2 id="new-document-heading">{t('documents.newDocument')}</h2>
        {canPost ? (
          <DocumentPostForm
            locale={locale}
            canPostToSchool={list.canPostToSchool}
            classes={list.classes.map((cls) => ({ id: cls.id, name: cls.name }))}
          />
        ) : (
          <CreateClassStep locale={locale} text={t('documents.noClasses')} />
        )}
      </section>

      <section className="stack" aria-labelledby="documents-heading">
        <h2 id="documents-heading">{t('documents.listHeading')}</h2>
        {list.documents.length === 0 ? (
          <p className="muted">{t('documents.noDocuments')}</p>
        ) : (
          <ul className="list" aria-label={t('documents.listHeading')}>
            {list.documents.map(({ document, className, canRemove, canSeeReturns }) => (
              <li key={document.id} data-testid="document">
                <strong>{document.title}</strong>{' '}
                <span className="badge">{className ?? t('documents.forSchool')}</span>{' '}
                {document.mustReturn ? (
                  <span className="badge priority-high">{t('documents.returnBadge')}</span>
                ) : null}
                <br />
                <span className="hint">
                  {document.fileName} · {postedOn(document, locale)}
                </span>
                <p className="actions">
                  <a
                    className="button secondary"
                    href={`/api/documents/${document.id}`}
                    aria-label={t('documents.openLabel', { title: document.title })}
                  >
                    {t('documents.open')}
                  </a>
                  {document.mustReturn && canSeeReturns ? (
                    <Link
                      className="button secondary"
                      href={`/${locale}/app/documents/${document.id}`}
                      aria-label={t('documents.checkReturnsLabel', { title: document.title })}
                    >
                      {t('documents.checkReturns')}
                    </Link>
                  ) : null}
                  {canRemove ? (
                    <form action={deleteDocumentAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="documentId" value={document.id} />
                      <button
                        type="submit"
                        className="button secondary"
                        aria-label={t('documents.deleteLabel', { title: document.title })}
                      >
                        {t('documents.delete')}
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
