'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { Locale } from '@thp/i18n';
import { logOutAction } from '../app/_lib/actions.ts';
import { currentPath } from '../server/app-menu.ts';
import { NavIcon, type NavIconName } from './nav-icons.tsx';

export interface NavLink {
  readonly href: string;
  readonly label: string;
  readonly icon: NavIconName;
  /** A count waiting for the teacher, such as prep batches to review; hidden at zero. */
  readonly badge?: number;
}

export interface NavGroup {
  readonly title: string;
  readonly links: readonly NavLink[];
}

function NavLinks(props: {
  readonly links: readonly NavLink[];
  readonly current: string | null;
  readonly onOpen: () => void;
}) {
  return (
    <ul>
      {props.links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            aria-current={link.href === props.current ? 'page' : undefined}
            onClick={props.onOpen}
          >
            <NavIcon name={link.icon} />
            {link.label}
            {link.badge === undefined || link.badge === 0 ? null : (
              <span className="nav-badge" data-testid="nav-badge">
                {link.badge}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The app's sidebar navigation: the everyday pages, always in sight, then named groups that open
 * with one tap. The group of the open page is open, and a closed group shows what waits inside.
 * On small screens a menu button shows or hides it all.
 */
export function AppNav(props: {
  readonly locale: Locale;
  readonly label: string;
  readonly menuLabel: string;
  readonly logOutLabel: string;
  readonly everyday: readonly NavLink[];
  readonly groups: readonly NavGroup[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const all = [...props.everyday, ...props.groups.flatMap((group) => group.links)];
  const current = currentPath(
    pathname,
    all.map((link) => link.href),
  );
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls="app-nav"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <NavIcon name="menu" />
        {props.menuLabel}
      </button>
      <nav id="app-nav" aria-label={props.label} className="sidebar-nav" data-open={open}>
        {props.everyday.length === 0 ? null : (
          <NavLinks links={props.everyday} current={current} onOpen={close} />
        )}
        <div className="nav-groups">
          {props.groups.map((group) => {
            const here = group.links.some((link) => link.href === current);
            const waiting = group.links.reduce((sum, link) => sum + (link.badge ?? 0), 0);
            return (
              // Keyed by where the teacher is, so entering a group opens it and leaving closes it.
              <details className="nav-group" key={`${group.title}${String(here)}`} open={here}>
                <summary>
                  <span>{group.title}</span>
                  {waiting === 0 ? null : <span className="nav-badge nav-waiting">{waiting}</span>}
                </summary>
                <NavLinks links={group.links} current={current} onOpen={close} />
              </details>
            );
          })}
        </div>
        <form action={logOutAction} className="nav-logout">
          <input type="hidden" name="locale" value={props.locale} />
          <button type="submit">
            <NavIcon name="logOut" />
            {props.logOutLabel}
          </button>
        </form>
      </nav>
    </>
  );
}
