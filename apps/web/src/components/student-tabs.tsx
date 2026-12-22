import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import { studentTabs, type StudentTab } from '../server/student-tabs.ts';

const labelKey = {
  profile: 'skills.tabProfile',
  work: 'skills.tabWork',
  observations: 'observe.tab',
  notes: 'skills.tabNotes',
} as const;

/** The Student 360 sections as links, so each one has its own address and works without JS. */
export function StudentTabs(props: {
  readonly locale: Locale;
  readonly path: string;
  readonly current: StudentTab;
}) {
  const t = createTranslator(props.locale);
  return (
    <nav className="student-tabs no-print" aria-label={t('skills.tabsLabel')}>
      {studentTabs.map((tab) => (
        <Link
          key={tab}
          href={tab === 'profile' ? props.path : `${props.path}?tab=${tab}`}
          className="student-tab"
          aria-current={tab === props.current ? 'page' : undefined}
        >
          {t(labelKey[tab])}
        </Link>
      ))}
    </nav>
  );
}
