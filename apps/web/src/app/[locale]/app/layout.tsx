import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { hasConfirmedEmail, isAdminOf } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { AppNav, type NavGroup } from '../../../components/app-nav.tsx';
import { TimeZoneCookie } from '../../../components/browser-helpers.tsx';
import { WatchHow, type WatchHowVideo } from '../../../components/watch-how.tsx';
import { ConfirmEmailBanner } from '../../../components/confirm-email-forms.tsx';
import { Logo } from '../../../components/logo.tsx';
import { SampleBar } from '../../../components/sample-bar.tsx';
import { getAppContainer } from '../../../container.ts';
import { tourChapters, type TourChapterId } from '../../../server/demo-tour.ts';
import { demoVideo } from '../../../server/demo-videos.ts';
import { requireUser } from '../../_lib/auth.ts';
import { teacherTimeZone } from '../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../locale-param.ts';

export const dynamic = 'force-dynamic';

export default async function AppLayout(props: LocaleParams & { readonly children: ReactNode }) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  // Open after a plan ends too, for the plans page, Settings (download or delete) and logging out.
  const { user, school, access } = await requireUser(locale, { needsAccess: false });
  const app = getAppContainer();
  // A new school is named before anything else (not once its plan has ended: billing comes first).
  if (access.hasAccess && (await app.nameSchool.isNeeded(user))) redirect(`/${locale}/name-school`);
  const readyPrep = await app.countReadyPrepBatches.execute({ actor: user });
  const unreadMessages = await app.countUnreadFamilyMessages.execute({ actor: user });
  const newApplications = await app.countNewApplications.execute({ actor: user });
  const canInvite = await app.getInvitePage.isOpenTo(user);
  const managesSchool = await app.getSchoolOverview.isOpenTo(user);
  const deletion = await app.getSchoolDeletion.execute({ actor: user });
  const deletionDate =
    deletion === null
      ? null
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'long',
          timeZone: await teacherTimeZone(),
        }).format(deletion.deleteAfter);
  const managesDeletion = deletion !== null && (await app.requestSchoolDeletion.isOpenTo(user));
  const sample = await app.getSampleSchool.execute({ actor: user });
  // TeacherHubPro 2.0 (preview): the privacy center for whoever runs the school and its principal.
  const seesPrivacy = school.preview && (await app.listRecordViews.isOpenTo(user));
  // The structured pilot: the same people; a principal only views it.
  const seesPilot = school.preview && (await app.getPilots.isOpenTo(user));
  const base = `/${locale}/app`;
  const groups: NavGroup[] = [
    {
      title: t('nav.groupPlan'),
      links: [
        { href: base, label: t('nav.dashboard'), icon: 'dashboard' },
        { href: `${base}/plans`, label: t('nav.lessonPlans'), icon: 'plans' },
        { href: `${base}/assistant`, label: t('nav.assistant'), icon: 'assistant' },
        { href: `${base}/presentations`, label: t('nav.presentations'), icon: 'presentations' },
        { href: `${base}/rubrics`, label: t('nav.rubrics'), icon: 'rubrics' },
        { href: `${base}/curriculum`, label: t('curriculum.link'), icon: 'curriculum' },
        { href: `${base}/prep`, label: t('nav.prep'), icon: 'prep', badge: readyPrep },
        ...(school.preview
          ? [
              { href: `${base}/growth`, label: t('skills.growthNav'), icon: 'growth' as const },
              { href: `${base}/library`, label: t('skills.libraryNav'), icon: 'library' as const },
            ]
          : []),
      ],
    },
    {
      title: t('nav.groupTeach'),
      links: [
        { href: `${base}/classes`, label: t('nav.classes'), icon: 'classes' },
        { href: `${base}/attendance`, label: t('nav.attendance'), icon: 'attendance' },
        { href: `${base}/assignments`, label: t('nav.assignments'), icon: 'assignments' },
        { href: `${base}/students`, label: t('student360.navLink'), icon: 'students' },
        { href: `${base}/gradebook`, label: t('nav.gradebook'), icon: 'gradebook' },
        { href: `${base}/games`, label: t('nav.games'), icon: 'games' },
        { href: `${base}/live`, label: t('nav.live'), icon: 'live' },
        { href: `${base}/learning`, label: t('nav.learning'), icon: 'learning' },
        { href: `${base}/approvals`, label: t('nav.approvals'), icon: 'approvals' },
        {
          href: `${base}/announcements`,
          label: t('schoolNews.navAnnouncements'),
          icon: 'announcements',
        },
        {
          href: `${base}/school-calendar`,
          label: t('schoolNews.navCalendar'),
          icon: 'schoolCalendar',
        },
        { href: `${base}/lunch-menu`, label: t('lunchMenu.navLink'), icon: 'lunchMenu' },
        { href: `${base}/documents`, label: t('documents.navLink'), icon: 'documents' },
        { href: `${base}/consent`, label: t('consent.navLink'), icon: 'consent' },
        {
          href: `${base}/messages`,
          label: t('familyMessages.navLink'),
          icon: 'messages',
          badge: unreadMessages,
        },
      ],
    },
    {
      title: t('nav.groupAccount'),
      links: [
        { href: `${base}/semesters`, label: t('nav.semesters'), icon: 'semesters' },
        { href: `${base}/billing`, label: t('nav.billing'), icon: 'billing' },
        ...(canInvite
          ? [{ href: `${base}/invite`, label: t('nav.invite'), icon: 'invite' as const }]
          : []),
        ...(managesSchool
          ? [
              {
                href: `${base}/applications`,
                label: t('admissions.navLink'),
                icon: 'applications' as const,
                badge: newApplications,
              },
              {
                href: `${base}/school`,
                label: t('nav.schoolOverview'),
                icon: 'schoolOverview' as const,
              },
            ]
          : []),
        { href: `${base}/integrations`, label: t('nav.connectedTools'), icon: 'connectedTools' },
        { href: `${base}/settings`, label: t('nav.settings'), icon: 'settings' },
      ],
    },
  ];
  const adminLinks: NavGroup['links'] = [
    ...(isAdminOf(user, user.schoolId)
      ? [{ href: `${base}/admin`, label: t('nav.schoolUsers'), icon: 'admin' as const }]
      : []),
    // A principal views the school learning dashboard; admins reach it from the school overview.
    ...(school.preview && user.role === 'principal'
      ? [
          {
            href: `${base}/school/learning`,
            label: t('skills.schoolNav'),
            icon: 'schoolOverview' as const,
          },
          {
            href: `${base}/school/curriculum-map`,
            label: t('standards.mapTitle'),
            icon: 'curriculum' as const,
          },
        ]
      : []),
    ...(seesPrivacy
      ? [{ href: `${base}/privacy`, label: t('skills.privacyNav'), icon: 'privacy' as const }]
      : []),
    ...(seesPilot
      ? [{ href: `${base}/pilot`, label: t('skills.pilotNav'), icon: 'pilot' as const }]
      : []),
    // Verified impact reports: the same people as the pilot; a principal only views them.
    ...(seesPilot
      ? [{ href: `${base}/impact`, label: t('skills.impactNav'), icon: 'impact' as const }]
      : []),
    ...(user.role === 'super_admin'
      ? [{ href: `${base}/super-admin`, label: t('nav.superAdmin'), icon: 'superAdmin' as const }]
      : []),
  ];
  if (adminLinks.length > 0) groups.push({ title: t('nav.groupAdmin'), links: adminLinks });
  // Once the trial or plan ends, only choosing a plan and Settings (download or delete) are left.
  const shownGroups: NavGroup[] = access.hasAccess
    ? groups
    : [
        {
          title: t('nav.groupAccount'),
          links: [
            { href: `${base}/billing`, label: t('nav.billing'), icon: 'billing' },
            { href: `${base}/settings`, label: t('nav.settings'), icon: 'settings' },
          ],
        },
      ];

  // "Watch how" videos for the pages a teacher can open (none once the plan has ended).
  const watchHow: Partial<Record<TourChapterId, WatchHowVideo>> = {};
  for (const chapter of access.hasAccess ? tourChapters : []) {
    const video = demoVideo(locale, `chapter-${chapter.id}`);
    const title = t(`demo.chapters.${chapter.id}.title`);
    if (video !== null)
      watchHow[chapter.id] = {
        video,
        summary: t('nav.watchHow', { title }),
        label: t('demo.player.label', { title }),
      };
  }

  return (
    <div className="app">
      <aside className="sidebar no-print">
        <div className="sidebar-top">
          <Link href={base} className="brand">
            <Logo />
          </Link>
          <p className="school-name" data-testid="school-name">
            {school.name}
          </p>
        </div>
        <AppNav
          locale={locale}
          label={t('app.name')}
          menuLabel={t('nav.menu')}
          logOutLabel={t('nav.logOut')}
          groups={shownGroups}
        />
      </aside>
      <main className="app-main">
        {sample === null ? null : <SampleBar locale={locale} sample={sample} now={new Date()} />}
        {deletionDate === null ? null : (
          <section className="alert deletion-banner no-print" role="status">
            <p>{t('schoolDeletion.notice', { date: deletionDate })}</p>
            {managesDeletion ? (
              <Link href={`${base}/settings#delete-heading`} className="button secondary">
                {t('schoolDeletion.manage')}
              </Link>
            ) : null}
          </section>
        )}
        {hasConfirmedEmail(user) ? null : <ConfirmEmailBanner locale={locale} email={user.email} />}
        <WatchHow locale={locale} videos={watchHow} fallback={t('demo.player.fallback')} />
        {props.children}
      </main>
      <TimeZoneCookie />
    </div>
  );
}
