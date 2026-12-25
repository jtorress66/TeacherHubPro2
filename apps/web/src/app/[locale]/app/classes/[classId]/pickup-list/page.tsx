import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../../../components/browser-helpers.tsx';
import { TableScroll } from '../../../../../../components/table-scroll.tsx';
import { AddStudentsStep } from '../../../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; classId: string }> };

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('contacts.pickupLink') };
}

/** A printable sheet for the office: who may pick up each student, and whom to call. */
export default async function PickupListPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const { classId } = await props.params;
  const app = getAppContainer();
  const cls = await app.getClass.execute({ actor: user, classId: classId as ClassId });
  const list = await app.classPickupList.execute({ actor: user, classId: classId as ClassId });
  if (!cls.ok || !list.ok) notFound();

  return (
    <section className="stack">
      <p className="no-print">
        <Link href={`/${locale}/app/classes/${classId}`}>← {t('classes.back')}</Link>
      </p>
      <h1>{t('contacts.pickupTitle', { className: cls.value.name })}</h1>
      <p className="muted">{t('contacts.pickupIntro')}</p>
      <p className="no-print">
        <PrintButton locale={locale} label={t('contacts.print')} />
      </p>
      {list.value.length === 0 ? <AddStudentsStep locale={locale} classId={classId} /> : null}
      <TableScroll>
        <table className="roster" data-testid="pickup-list" aria-label={t('contacts.pickupLink')}>
          <thead>
            <tr>
              <th scope="col">{t('contacts.col_student')}</th>
              <th scope="col">{t('contacts.col_pickUp')}</th>
              <th scope="col">{t('contacts.col_emergency')}</th>
            </tr>
          </thead>
          <tbody>
            {list.value.map(({ student, pickUp, emergency }) => (
              <tr key={student.id}>
                <th scope="row">
                  {student.lastName}, {student.firstName}
                </th>
                <td>{pickUp.length === 0 ? t('contacts.notSet') : pickUp.join(', ')}</td>
                <td>
                  {emergency.length === 0
                    ? t('contacts.notSet')
                    : emergency.map((e, i) => (
                        <span key={i}>
                          {i === 0 ? null : <br />}
                          {e.name} ({t(`contacts.rel_${e.relationship}`)}): {e.phone}
                        </span>
                      ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
