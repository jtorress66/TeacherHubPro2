import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { CreateClassStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import { TableScroll } from '../../../../components/table-scroll.tsx';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** Assignments in the menu: the teacher's classes, each opening its Assignments page. */
export default async function AssignmentsOverviewPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const classes = await getAppContainer().listClasses.execute({ actor: user });

  return (
    <section className="stack">
      <h1>{t('assignmentsPage.title')}</h1>
      <p className="muted">{t('assignmentsPage.intro')}</p>
      {classes.length === 0 ? (
        <CreateClassStep locale={locale} />
      ) : (
        <TableScroll>
          <table className="roster">
            <tbody>
              {classes.map((cls) => (
                <tr key={cls.id}>
                  <th scope="row">{cls.name}</th>
                  <td className="row-actions">
                    <Link
                      href={`/${locale}/app/classes/${cls.id}/assignments`}
                      aria-label={t('assignmentsPage.openFor', { name: cls.name })}
                    >
                      {t('assignmentsPage.open')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </section>
  );
}
