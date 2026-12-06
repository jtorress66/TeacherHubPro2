import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { AuthShell } from '../../../components/auth-shell.tsx';
import { notListed } from '../../../server/marketing-pages.ts';
import { unsubscribeAction } from '../../_lib/marketing-actions.ts';
import { localeFrom, type LocaleParams } from '../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<{ token?: string; done?: string; invalid?: string }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return {
    title: createTranslator(await localeFrom(props))('followUps.unsubscribeTitle'),
    robots: notListed,
  };
}

/**
 * Where a check-in email's unsubscribe link lands. A button confirms it, so a mail scanner that
 * opens the link does not unsubscribe anyone.
 */
export default async function UnsubscribePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const search = await props.searchParams;
  const token = typeof search.token === 'string' ? search.token : '';
  const status =
    search.done !== undefined
      ? 'done'
      : search.invalid !== undefined || token === ''
        ? 'invalid'
        : null;
  return (
    <AuthShell
      locale={locale}
      title={t('followUps.unsubscribeTitle')}
      footer={<Link href={`/${locale}`}>TeacherHubPro</Link>}
    >
      {status === 'done' ? (
        <p role="status">{t('followUps.unsubscribeDone')}</p>
      ) : status === 'invalid' ? (
        <p role="alert">{t('followUps.unsubscribeInvalid')}</p>
      ) : (
        <form action={unsubscribeAction} className="stack">
          <p>{t('followUps.unsubscribeIntro')}</p>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="button">
            {t('followUps.unsubscribeButton')}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
