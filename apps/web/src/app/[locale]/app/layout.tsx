import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { hasConfirmedEmail, isAdminOf } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { AppNav, type NavGroup, type NavLink } from '../../../components/app-nav.tsx';
import { TimeZoneCookie } from '../../../components/browser-helpers.tsx';
import { WatchHow, type WatchHowVideo } from '../../../components/watch-how.tsx';
import { ConfirmEmailBanner } from '../../../components/confirm-email-forms.tsx';
import { Logo } from '../../../components/logo.tsx';
import { SampleBar } from '../../../components/sample-bar.tsx';
import { getAppContainer } from '../../../container.ts';
import {
  afterPlanLinks,
  appMenu,
  menuTitles,
  type MenuCount,
  type MenuLink,
} from '../../../server/app-menu.ts';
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
  const counts: Readonly<Record<MenuCount, number>> = {
    prep: readyPrep,
    messages: unreadMessages,
    applications: newApplications,
  };
  const menu = appMenu({
    has2: school.preview,
    invites: canInvite,
    managesSchool,
    managesUsers: isAdminOf(user, user.schoolId),
    isPrincipal: user.role === 'principal',
    seesPrivacy,
    seesPilot,
    isSuperAdmin: user.role === 'super_admin',
  });
  const shown = (links: readonly MenuLink[]): NavLink[] =>
    links.map(({ path, label, icon, count }) => ({
      href: `${base}${path}`,
      label: t(label),
      icon,
      ...(count === undefined ? {} : { badge: counts[count] }),
    }));
  // Once the trial or plan ends, only choosing a plan and Settings (download or delete) are left.
  const everyday = shown(access.hasAccess ? menu.everyday : afterPlanLinks);
  const groups: NavGroup[] = access.hasAccess
    ? menu.groups.map(({ id, links }) => ({
        title: t(`nav.${menuTitles[id]}`),
        links: shown(links),
      }))
    : [];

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
          everyday={everyday}
          groups={groups}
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
