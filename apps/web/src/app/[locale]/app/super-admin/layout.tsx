import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

/**
 * The super admin pages (overview, business assistant, blog, SEO, schools, users, import, blocked
 * domains, leads) are the founder's business tools: anyone but a super admin gets "not found",
 * before any page loads. Each page's use cases check again.
 */
export default async function SuperAdminLayout(
  props: LocaleParams & { readonly children: ReactNode },
) {
  const locale = await localeFrom(props);
  const { user } = await requireUser(locale, { needsAccess: false });
  if (user.role !== 'super_admin') notFound();
  return props.children;
}
