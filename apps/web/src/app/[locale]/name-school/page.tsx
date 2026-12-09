import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { AuthShell } from '../../../components/auth-shell.tsx';
import { NameSchoolForm } from '../../../components/name-school-form.tsx';
import { getAppContainer } from '../../../container.ts';
import { requireUser } from '../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../locale-param.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('nameSchool.title') };
}

/** The first thing a new school's owner does: give it its own name instead of "My School". */
export default async function NameSchoolPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  if (!(await getAppContainer().nameSchool.isNeeded(user))) redirect(`/${locale}/app`);
  return (
    <AuthShell
      locale={locale}
      title={t('nameSchool.title')}
      subtitle={t('nameSchool.intro')}
      footer={null}
    >
      <NameSchoolForm locale={locale} />
    </AuthShell>
  );
}
