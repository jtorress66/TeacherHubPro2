import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { PublicApplicationForm } from '../../../../components/admission-forms.tsx';
import { getAppContainer } from '../../../../container.ts';
import { LanguagePicker } from '../../language-picker.tsx';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; code: string }>;
  readonly searchParams: Promise<{ sent?: string }>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** A school's public application form, opened from the link the school shares. */
export default async function ApplyPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { code } = await props.params;
  const { sent } = await props.searchParams;
  const form = await getAppContainer().openApplicationForm.execute({ code });
  const path = `/apply/${encodeURIComponent(code)}`;
  const logo =
    !form.ok || form.value.logoKey === null ? null : (
      // A plain <img>: the logo comes from our own route, sized by CSS.
      <img
        src={`/api/school-logo/apply/${encodeURIComponent(code)}?v=${encodeURIComponent(form.value.logoKey)}`}
        alt={form.value.schoolName}
        className="application-school-logo"
        data-testid="application-school-logo"
      />
    );

  return (
    <main className="student-page stack application-page">
      <LanguagePicker current={locale} label={t('language.label')} path={path} />
      {!form.ok ? (
        <p role="alert" className="alert">
          {t('admissions.closed')}
        </p>
      ) : sent === '1' ? (
        <section className="stack" aria-labelledby="sent-heading">
          {logo}
          <h1 id="sent-heading">{t('admissions.sentTitle')}</h1>
          <p className="notice" role="status">
            {t('admissions.sentText', { school: form.value.schoolName })}
          </p>
        </section>
      ) : (
        <>
          {logo}
          <h1>{t('admissions.formTitle', { school: form.value.schoolName })}</h1>
          {form.value.welcome === null ? null : (
            <p className="announcement-body">{form.value.welcome}</p>
          )}
          <p>{t('admissions.formIntro')}</p>
          <PublicApplicationForm
            locale={locale}
            code={code}
            grades={form.value.grades}
            schoolYears={form.value.schoolYears}
          />
        </>
      )}
    </main>
  );
}
