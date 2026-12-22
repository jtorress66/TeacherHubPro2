import type { Metadata } from 'next';
import { LinkJoin } from '../../../../../components/live/link-join.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; token: string }> };

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** The class's live game or lesson, joined from the student's own link: no PIN, no name to pick. */
export default async function StudentLivePage(props: Props) {
  const locale = await localeFrom(props);
  const { token } = await props.params;
  return <LinkJoin locale={locale} realtimeUrl={getAppContainer().realtimeUrl} token={token} />;
}
