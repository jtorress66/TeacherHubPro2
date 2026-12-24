import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';

export type StandardsTab = 'common_core' | 'puerto_rico' | 'own';

/** The lists to look codes up in, and the school's own: by name, or to add when it has none. */
export function StandardsTabs(props: {
  readonly locale: Locale;
  readonly current: StandardsTab;
  readonly ownName: string | null;
  readonly canManage: boolean;
}) {
  const t = createTranslator(props.locale);
  const base = `/${props.locale}/app/standards`;
  const tab = (id: StandardsTab, href: string, label: string) => (
    <Link
      href={href}
      className={props.current === id ? 'button' : 'button secondary'}
      aria-current={props.current === id ? 'page' : undefined}
    >
      {label}
    </Link>
  );
  return (
    <nav className="actions" aria-label={t('standards.sets')}>
      {props.ownName === null ? null : tab('own', `${base}/own`, props.ownName)}
      {tab('common_core', `${base}?set=cc`, t('standards.set_common_core'))}
      {tab('puerto_rico', `${base}?set=pr`, t('standards.set_puerto_rico'))}
      {props.ownName === null && props.canManage
        ? tab('own', `${base}/own`, `+ ${t('ownStandards.add')}`)
        : null}
    </nav>
  );
}
