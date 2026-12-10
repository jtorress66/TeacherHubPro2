import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import type { ReportCardPage, ReportCardSection } from '@thp/ports';
import { TableScroll } from '../../../../../../../components/table-scroll.tsx';
import { PrintButton } from '../../../../../../../components/browser-helpers.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { reportCardPages } from '../../../../../../../server/report-card-document.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; classId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

function Section({ section }: { readonly section: ReportCardSection }) {
  switch (section.kind) {
    case 'facts':
      return (
        <dl className="report-card-facts">
          {section.items.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      );
    case 'table':
      return section.rows.length === 0 ? (
        <section>
          <h3>{section.title}</h3>
          <p>{section.empty}</p>
        </section>
      ) : (
        <TableScroll>
          <table className="report">
            <caption>{section.title}</caption>
            <thead>
              <tr>
                {section.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) =>
                    column === 0 ? (
                      <th key={column} scope="row">
                        {cell}
                      </th>
                    ) : (
                      <td key={column}>{cell}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      );
    case 'text':
      return (
        <section>
          <h3>{section.title}</h3>
          <p className="pre-line">{section.text}</p>
        </section>
      );
    case 'signatures':
      return (
        <ul className="report-card-signatures">
          {section.labels.map((label) => (
            <li key={label}>
              {label}
              <span className="signature-line" aria-hidden="true" />
            </li>
          ))}
        </ul>
      );
  }
}

function Card({ card }: { readonly card: ReportCardPage }) {
  return (
    <article className="stack report-card-page">
      <header>
        <p>
          <strong>{card.schoolName}</strong>
        </p>
        {card.schoolDetails === null ? null : <p className="muted">{card.schoolDetails}</p>}
      </header>
      <h2>{card.title}</h2>
      {card.sections.map((section, index) => (
        <Section key={index} section={section} />
      ))}
    </article>
  );
}

/**
 * A class's report cards as a web page, to print or save as a PDF from the browser. Unlike the
 * downloaded PDF, a browser's PDF keeps the headings and tables for screen readers (WCAG 1.3.1).
 */
export default async function PrintReportCardsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const found = await app.getReportCards.execute({ actor: user, classId: classId as ClassId });
  if (!found.ok) notFound();
  const pages = reportCardPages(found.value, locale, app.today(await teacherTimeZone()));
  const back = `/${locale}/app/classes/${found.value.cls.id}/report-cards`;

  return (
    <div className="stack report-card-print">
      <p className="actions no-print">
        <Link href={back}>← {t('reportCards.title')}</Link>
        <PrintButton locale={locale} />
      </p>
      <h1 className="no-print">
        {t('reportCards.title')}: {found.value.cls.name}
      </h1>
      {pages === null ? (
        <p className="muted">{t('reportCards.noStudents')}</p>
      ) : (
        pages.map((card, index) => <Card key={index} card={card} />)
      )}
    </div>
  );
}
