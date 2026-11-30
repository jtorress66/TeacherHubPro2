import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { SchoolDocumentId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ReviewForm } from '../../../../../components/document-forms.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; documentId: string }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('documents.pageTitle') };
}

/**
 * The returns checklist for one document: every student it is for, the newest file their family
 * sent, and the review. Only whoever runs the school, or the class's teacher, sees it.
 */
export default async function DocumentReturnsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const { documentId } = await props.params;
  const found = await getAppContainer().getDocumentReturns.execute({
    actor: user,
    documentId: documentId as SchoolDocumentId,
  });
  if (!found.ok) notFound();
  const { document, rows } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/documents`}>{t('documents.back')}</Link>
      </p>
      <h1>{t('documents.returnsTitle', { title: document.title })}</h1>
      <p>{t('documents.returnsIntro')}</p>
      <p className="notice">{t('documents.privacyNote')}</p>
      <TableScroll>
        <table
          className="roster"
          aria-label={t('documents.returnsTitle', { title: document.title })}
        >
          <thead>
            <tr>
              <th scope="col">{t('documents.col_student')}</th>
              <th scope="col">{t('schoolExport.col_class')}</th>
              <th scope="col">{t('documents.col_status')}</th>
              <th scope="col">{t('documents.col_file')}</th>
              <th scope="col">{t('documents.col_note')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, className, latest }) => {
              const name = `${student.firstName} ${student.lastName}`;
              return (
                <tr key={student.id} data-testid="return-row">
                  <th scope="row">{name}</th>
                  <td>{className}</td>
                  <td>{t(`documents.status_${latest?.status ?? 'missing'}`)}</td>
                  <td>
                    {latest === null ? (
                      '—'
                    ) : (
                      <>
                        <a
                          href={`/api/documents/returns/${latest.id}`}
                          aria-label={t('documents.openFileLabel', { name })}
                        >
                          {t('documents.openFile')}
                        </a>
                        <br />
                        <span className="hint">{day.format(latest.uploadedAt)}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {latest === null ? null : (
                      <>
                        {latest.note === null ? null : <p>{latest.note}</p>}
                        <ReviewForm
                          locale={locale}
                          documentId={document.id}
                          returnId={latest.id}
                          studentName={name}
                        />
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
