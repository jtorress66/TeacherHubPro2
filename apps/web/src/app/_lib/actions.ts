'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { decodeArrival } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import {
  logInForm,
  parseForm,
  profileForm,
  schoolForm,
  signUpForm,
  upgradeForm,
  type FieldErrors,
} from '../../server/forms.ts';
import { afterLogInPath, LTI_LINK_COOKIE } from '../../server/lti.ts';
import { REFERRAL_COOKIE } from '../../server/referral.ts';
import { ARRIVAL_COOKIE } from '../../server/arrival.ts';
import {
  safeNextPath,
  SIGN_IN_CONFIRM_COOKIE,
  signInProblem,
} from '../../server/sign-in-confirm.ts';
import {
  landSignIn,
  requireUser,
  setSessionCookie,
  signInBrowser,
  takeSessionCookie,
} from './auth.ts';
import { record } from './activity.ts';
import { callerAddress, throttle } from './limits.ts';

export interface FormState {
  /** What the teacher sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** The account is suspended: the form adds a link to the contact page. */
  readonly suspended?: boolean;
}

const fieldMessages = (errors: FieldErrors, locale: Locale, data: FormData): FormState => {
  const t = createTranslator(locale);
  return {
    values: submittedValues(data),
    errors: Object.fromEntries(
      Object.entries(errors).map(([field, code]) => [field, t(`errors.${code}`)]),
    ),
  };
};

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

export async function signUpAction(_state: FormState, data: FormData): Promise<FormState> {
  const form = parseForm(signUpForm, data);
  if (!form.ok) return fieldMessages(form.error, localeOf(data), data);
  const { locale, ...fields } = form.value;
  const limited = await throttle([['signUp', await callerAddress()]]);
  if (limited !== null) return rejectedForm(limited, locale, data);
  const result = await getAppContainer().signUp.execute({
    ...fields,
    language: locale,
    defaultSchoolName: createTranslator(locale)('defaults.schoolName'),
    userAgent: (await signInBrowser()).userAgent,
    referralCode: (await cookies()).get(REFERRAL_COOKIE)?.value ?? null,
    arrival: decodeArrival((await cookies()).get(ARRIVAL_COOKIE)?.value),
  });
  if (!result.ok) return rejectedForm(result.error, locale, data);
  await setSessionCookie(result.value.sessionToken);
  redirect(`/${locale}/app`);
}

export async function logInAction(_state: FormState, data: FormData): Promise<FormState> {
  const form = parseForm(logInForm, data);
  if (!form.ok) return fieldMessages(form.error, localeOf(data), data);
  const { locale, ...credentials } = form.value;
  const limited = await throttle([
    ['logInEmail', credentials.email],
    ['logInAddress', await callerAddress()],
  ]);
  if (limited !== null) return rejectedForm(limited, locale, data);
  const result = await getAppContainer().logIn.execute({
    ...credentials,
    browser: await signInBrowser(),
  });
  if (!result.ok) {
    const { errors, values } = rejectedForm(result.error, locale, data);
    const suspended = 'code' in result.error && result.error.code === 'account_suspended';
    return suspended ? { errors, values, suspended } : { errors, values };
  }
  // A course system launch waiting to be linked comes back to its linking page.
  const next = afterLogInPath(locale, (await cookies()).has(LTI_LINK_COOKIE));
  redirect(await landSignIn(result.value.signIn, locale, next));
}

const nextOf = (data: FormData, locale: Locale): string => {
  const next = data.get('next');
  return safeNextPath(typeof next === 'string' ? next : null) ?? `/${locale}/app`;
};

/** Takes the ticket of a sign-in waiting for confirmation; it works once. */
async function takePendingSignIn(): Promise<string | undefined> {
  const store = await cookies();
  const ticket = store.get(SIGN_IN_CONFIRM_COOKIE)?.value;
  store.delete(SIGN_IN_CONFIRM_COOKIE);
  return ticket;
}

/** "Continue here": signs this browser in and every other device of the account out. */
export async function confirmSignInAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const ticket = await takePendingSignIn();
  const result =
    ticket === undefined
      ? null
      : await getAppContainer().confirmSignIn.execute({
          ticket,
          userAgent: (await signInBrowser()).userAgent,
        });
  if (!result?.ok) {
    redirect(`/${locale}/login?error=${signInProblem(result?.error)}`);
  }
  await setSessionCookie(result.value.sessionToken);
  redirect(nextOf(data, locale));
}

/** "Cancel": back to the log in page; nothing changes, and the other device stays signed in. */
export async function cancelSignInAction(data: FormData): Promise<void> {
  await takePendingSignIn();
  redirect(`/${localeOf(data)}/login`);
}

export async function logOutAction(data: FormData): Promise<void> {
  const token = await takeSessionCookie();
  if (token !== undefined) await getAppContainer().logOut.execute(token);
  redirect(`/${localeOf(data)}`);
}

export async function updateProfileAction(_state: FormState, data: FormData): Promise<FormState> {
  const form = parseForm(profileForm, data);
  if (!form.ok) return fieldMessages(form.error, localeOf(data), data);
  const { user } = await requireUser(form.value.locale);
  const result = await getAppContainer().updateProfile.execute({
    actor: user,
    name: form.value.name,
    language: form.value.language,
  });
  if (!result.ok) return rejectedForm(result.error, form.value.locale, data);
  // A new language shows the app in that language straight away.
  if (result.value.language !== form.value.locale)
    redirect(`/${result.value.language}/app/settings`);
  return { saved: true };
}

export async function updateSchoolAction(_state: FormState, data: FormData): Promise<FormState> {
  const form = parseForm(schoolForm, data);
  if (!form.ok) return fieldMessages(form.error, localeOf(data), data);
  const { locale, planFormat, standardsList, ...details } = form.value;
  const { user, school } = await requireUser(locale);
  const result = await getAppContainer().updateSchoolDetails.execute({
    actor: user,
    schoolId: school.id,
    details: {
      ...details,
      ...(planFormat === undefined ? {} : { planFormat }),
      ...(standardsList === undefined ? {} : { standardsList }),
    },
  });
  if (!result.ok) return rejectedForm(result.error, locale, data);
  await record(user, 'school_updated', school.id);
  // The school name shows in the app header and drives the setup checklist.
  revalidatePath(`/${locale}/app`, 'layout');
  return { saved: true };
}

export async function upgradeAction(_state: FormState, data: FormData): Promise<FormState> {
  const form = parseForm(upgradeForm, data);
  if (!form.ok) return fieldMessages(form.error, localeOf(data), data);
  const { locale, plan, quantity } = form.value;
  const { user } = await requireUser(locale, { needsAccess: false });
  const result = await getAppContainer().startCheckout.execute({
    actor: user,
    planId: plan,
    quantity,
    locale,
  });
  if (!result.ok) return rejectedForm(result.error, locale, data);
  redirect(result.value.url);
}

/** Opens the payment provider's billing page: card, receipts and cancelling. */
export async function manageBillingAction(_state: FormState, data: FormData): Promise<FormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const result = await getAppContainer().openBillingPortal.execute({ actor: user, locale });
  if (!result.ok) return rejectedForm(result.error, locale, data);
  redirect(result.value.url);
}

/** Only addresses inside the app are followed, so links cannot redirect elsewhere. */
const insideApp = (url: string | null, fallback: string): string => {
  const appUrl = getAppContainer().appUrl;
  return url?.startsWith(`${appUrl}/`) ? url : fallback;
};

/** The "Pay" button of the in-app test checkout. Missing when a real provider is configured. */
export async function payLocalCheckoutAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { school, subscription } = await requireUser(locale, { needsAccess: false });
  const simulator = getAppContainer().localCheckout;
  const form = parseForm(upgradeForm, data);
  const billing = `${getAppContainer().appUrl}/${locale}/app/billing`;
  if (!simulator || !form.ok || subscription?.id !== data.get('subscription')) {
    redirect(`${billing}?checkout=unavailable`);
  }
  const paid = await simulator.pay({
    subscriptionId: subscription.id,
    schoolId: school.id,
    planId: form.value.plan,
    quantity: form.value.quantity,
  });
  const success = data.get('success');
  redirect(
    paid.ok
      ? insideApp(typeof success === 'string' ? success : null, billing)
      : `${billing}?checkout=unavailable`,
  );
}
