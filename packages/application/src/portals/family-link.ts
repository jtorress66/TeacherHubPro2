import { isUsable, ok, type PortalLink, type Result } from '@thp/domain';
import type { PortalLinkRepository, TokenHasher } from '@thp/ports';
import { requireOpenSchool, type SchoolAccessDeps } from '../accounts/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';

export interface FamilyLinkDeps extends SchoolAccessDeps {
  readonly portalLinks: PortalLinkRepository;
  readonly tokenHasher: TokenHasher;
}

/**
 * The family portal link behind a token, the one way every family page gets in: an unknown,
 * revoked or expired link is not found, and a school whose trial or plan has ended is closed.
 */
export async function openFamilyLink(
  deps: FamilyLinkDeps,
  token: string,
): Promise<Result<PortalLink, UseCaseError>> {
  const link = await deps.portalLinks.findByTokenHash(await deps.tokenHasher.hash(token));
  if (link === null || !isUsable(link, deps.clock.now())) return fail('not_found');
  const open = await requireOpenSchool(deps, link.schoolId);
  return open.ok ? ok(link) : open;
}
