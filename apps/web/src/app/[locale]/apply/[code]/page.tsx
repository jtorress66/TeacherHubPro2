import type { Metadata } from 'next';
import { welcomeFor } from '@thp/domain';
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
  const welcome = form.ok ? welcomeFor(form.value, locale) : null;
  // The school's letterhead: its logo (when it has one) with its name beside it.
  const letterhead = !form.ok ? null : (
    <header className="application-school">
      {form.value.logoKey === null ? null : (
        // Decorative: the school's name is right beside it. The key changes with each upload.
        <img
          src={`/api/school-logo/apply/${encodeURIComponent(code)}?v=${encodeURIComponent(form.value.logoKey)}`}
          alt=""
          className="application-school-logo"
          data-testid="application-school-logo"
        />
      )}
      <p className="application-school-name" data-testid="application-school">
        {form.value.schoolName}
      </p>
    </header>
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
          {letterhead}
          <h1 id="sent-heading">{t('admissions.sentTitle')}</h1>
          <p className="notice" role="status">
            {t('admissions.sentText', { school: form.value.schoolName })}
          </p>
        </section>
      ) : (
        <>
          {letterhead}
          <h1>{t('admissions.formTitle')}</h1>
          <p data-testid="application-thanks">
            {t('admissions.thanks', { school: form.value.schoolName })}
          </p>
          {welcome === null ? null : (
            <p className="announcement-body" data-testid="application-welcome">
              {welcome}
            </p>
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
