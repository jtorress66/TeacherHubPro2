import { NextResponse, type NextRequest } from 'next/server';
import { decodeArrival, sessionLifetimeDays } from '@thp/domain';
import { createTranslator, defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import {
  decodeOAuthState,
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '../../../../../server/cookies.ts';
import { afterLogInPath, LTI_LINK_COOKIE } from '../../../../../server/lti.ts';
import { REFERRAL_COOKIE } from '../../../../../server/referral.ts';
import { ARRIVAL_COOKIE } from '../../../../../server/arrival.ts';
import {
  confirmSignInPath,
  SIGN_IN_CONFIRM_COOKIE,
  signInConfirmCookieOptions,
} from '../../../../../server/sign-in-confirm.ts';

export const dynamic = 'force-dynamic';

/** Google sends the browser back here with a code; the state must match the one we set. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const app = getAppContainer();
  const saved = decodeOAuthState(request.cookies.get(OAUTH_STATE_COOKIE)?.value);
  const locale = saved?.locale ?? defaultLocale;
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const failed = (reason: string) => {
    const response = NextResponse.redirect(`${app.appUrl}/${locale}/login?error=${reason}`);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  };
  if (saved === null || code === null || state !== saved.state) return failed('google_failed');

  const result = await app.signInWithGoogle.execute({
    code,
    redirectUri: `${app.appUrl}/api/auth/google/callback`,
    language: locale,
    defaultSchoolName: createTranslator(locale)('defaults.schoolName'),
    browser: {
      sessionToken: request.cookies.get(SESSION_COOKIE)?.value ?? null,
      userAgent: request.headers.get('user-agent'),
    },
    referralCode: request.cookies.get(REFERRAL_COOKIE)?.value ?? null,
    arrival: decodeArrival(request.cookies.get(ARRIVAL_COOKIE)?.value),
  });
  if (!result.ok) return failed(result.error.code);

  // A course system launch waiting to be linked comes back to its linking page.
  const next = afterLogInPath(locale, request.cookies.has(LTI_LINK_COOKIE));
  const { signIn } = result.value;
  // The account is in use on another device: ask first, on the confirmation page.
  if (signIn.kind === 'confirm') {
    const response = NextResponse.redirect(`${app.appUrl}${confirmSignInPath(locale, next)}`);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.set(
      SIGN_IN_CONFIRM_COOKIE,
      signIn.ticket,
      signInConfirmCookieOptions(app.appUrl),
    );
    return response;
  }
  const response = NextResponse.redirect(`${app.appUrl}${next}`);
  response.cookies.delete(OAUTH_STATE_COOKIE);
  const expires = new Date(Date.now() + sessionLifetimeDays * 24 * 60 * 60 * 1000);
  response.cookies.set(
    SESSION_COOKIE,
    signIn.sessionToken,
    sessionCookieOptions(app.appUrl, expires),
  );
  return response;
}
