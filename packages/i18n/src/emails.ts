import type { Locale } from './locales.ts';
import type { MessageKey } from './messages.ts';
import { createTranslator } from './translator.ts';

/** An email's content: a subject, an HTML body and the same in plain text. */
export interface EmailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

const escapeHtml = (text: string): string =>
  text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;');

interface Layout {
  readonly locale: Locale;
  readonly subject: string;
  readonly paragraphs: readonly string[];
  readonly button: { readonly label: string; readonly url: string } | null;
  readonly footer: readonly string[];
  /** Ends with the team's signature beside the logo, or the founder's own signature. */
  readonly signed: boolean | 'founder';
  /** Web addresses in the paragraphs become links. */
  readonly linkify?: boolean;
  /** A line under the signature with a link to stop these emails. */
  readonly unsubscribe?: { readonly line: string; readonly label: string; readonly url: string };
  /** The site's address, for the logo and the link; empty where none is configured. */
  readonly site: string;
}

const brandName = 'TeacherHubPro';
const muted = 'font-size:14px;color:#475569';

const logo = (site: string, size: number): string =>
  site === ''
    ? ''
    : `<img src="${escapeHtml(site)}/brand/logo-mark.png" width="${String(size)}" height="${String(size)}" alt="${brandName}" style="display:block;border:0;border-radius:8px">`;

const siteLink = (site: string): string =>
  site === ''
    ? ''
    : `<a href="${escapeHtml(site)}" style="color:#1d4ed8;text-decoration:none">${escapeHtml(new URL(site).host)}</a>`;

/** The logo and name above every email. */
const header = (site: string): string =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr>${
    site === '' ? '' : `<td style="padding-right:10px">${logo(site, 40)}</td>`
  }<td style="font-size:20px;font-weight:bold;color:#1d4ed8">${brandName}</td></tr></table>`;

/** The team's signature with the logo to its left, and the site underneath. */
function signature(text: string, site: string): string {
  const link = siteLink(site);
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr>${
    site === '' ? '' : `<td style="padding-right:10px;vertical-align:middle">${logo(site, 32)}</td>`
  }<td style="${muted};vertical-align:middle">${escapeHtml(text)}${link === '' ? '' : `<br>${link}`}</td></tr></table>`;
}

/** The button and the link spelled out, for emails that have one. */
function buttonHtml(button: Layout['button']): string[] {
  if (button === null) return [];
  const url = escapeHtml(button.url);
  return [
    `<p style="margin:24px 0"><a href="${url}" style="background:#1d4ed8;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${escapeHtml(button.label)}</a></p>`,
    `<p style="margin:0 0 16px;font-size:14px;color:#475569;word-break:break-all">${url}</p>`,
  ];
}

// A web address, without a full stop or comma that ends the sentence after it.
const webAddress = /https?:\/\/[^\s<]*[^\s<.,;:!?)]/gu;
const linked = (html: string): string =>
  html.replace(webAddress, (url) => `<a href="${url}" style="color:#1d4ed8">${url}</a>`);

/** The founder, who signs the automatic emails to leads and new accounts. */
const founder = {
  name: 'Juan H. Torres',
  phone: '(939) 459-0145',
  email: 'jtorres@teacherhubpro.com',
} as const;

/** The founder's signature lines, as plain text. */
function founderLines(locale: Locale, site: string): string[] {
  const t = createTranslator(locale);
  const demo =
    site === '' ? [] : [`${site} · ${t('followUps.signatureDemo')}: ${site}/${locale}/demo`];
  return [
    founder.name,
    `${t('followUps.signatureTitle')} · ${brandName}`,
    `${founder.phone} · ${founder.email}`,
    ...demo,
    t('followUps.signatureTagline'),
  ];
}

const blueLink = 'color:#1d4ed8;text-decoration:none';

/** The founder's signature: the logo, then name, title, phone, email, site and demo beside a green bar. */
function founderSignature(locale: Locale, site: string): string {
  const t = createTranslator(locale);
  const link = (url: string, label: string, style: string) =>
    `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;
  const brand =
    site === ''
      ? `<strong>${brandName}</strong>`
      : link(site, brandName, `${blueLink};font-weight:bold`);
  const web =
    site === ''
      ? ''
      : `<br>${link(site, new URL(site).host, blueLink)} &nbsp;·&nbsp; ${link(
          `${site}/${locale}/demo`,
          `▶ ${t('followUps.signatureDemo')}`,
          `${blueLink};font-weight:bold`,
        )}`;
  const lines = [
    `<strong style="font-size:16px">${escapeHtml(founder.name)}</strong>`,
    `<span style="color:#475569">${escapeHtml(t('followUps.signatureTitle'))} · </span>${brand}`,
    `${escapeHtml(founder.phone)} &nbsp;·&nbsp; ${link(`mailto:${founder.email}`, founder.email, 'color:#0f172a;text-decoration:none')}${web}`,
    `<span style="font-size:12px;color:#64748b">${escapeHtml(t('followUps.signatureTagline'))}</span>`,
  ];
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr>${
    site === '' ? '' : `<td style="padding-right:14px;vertical-align:top">${logo(site, 48)}</td>`
  }<td style="border-left:3px solid #84cc16;padding-left:12px;font-size:14px;color:#0f172a;line-height:1.6">${lines.join('<br>')}</td></tr></table>`;
}

/** One simple, accessible layout for every email: the brand, text, an optional button, and a footer. */
function render(layout: Layout): EmailContent {
  const { locale, subject, paragraphs, button, footer, signed, site } = layout;
  const t = createTranslator(locale);
  const p = (text: string) => {
    const html = escapeHtml(text).replace(/\n/gu, '<br>');
    return `<p style="margin:0 0 16px">${layout.linkify === true ? linked(html) : html}</p>`;
  };
  const stop = layout.unsubscribe;
  const link = siteLink(site);
  const html = [
    `<!doctype html><html lang="${locale}"><body style="font-family:Arial,sans-serif;color:#0f172a;line-height:1.5;max-width:560px;margin:0 auto;padding:24px">`,
    header(site),
    ...paragraphs.map(p),
    ...buttonHtml(button),
    '<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0 16px">',
    ...footer.map((line) => `<p style="margin:0 0 8px;${muted}">${escapeHtml(line)}</p>`),
    ...(signed === 'founder'
      ? [founderSignature(locale, site)]
      : signed
        ? [signature(t('emails.signature'), site)]
        : link === ''
          ? []
          : [`<p style="margin:0;${muted}">${link}</p>`]),
    ...(stop === undefined
      ? []
      : [
          `<p style="margin:24px 0 0;font-size:12px;color:#64748b">${escapeHtml(stop.line)} <a href="${escapeHtml(stop.url)}" style="color:#64748b">${escapeHtml(stop.label)}</a></p>`,
        ]),
    '</body></html>',
  ].join('\n');
  const buttonText = button === null ? [] : ['', `${button.label}: ${button.url}`];
  const closing = [
    ...footer,
    ...(signed === 'founder'
      ? founderLines(locale, site)
      : [...(signed ? [t('emails.signature')] : []), ...(site === '' ? [] : [site])]),
    ...(stop === undefined ? [] : ['', `${stop.line} ${stop.label}: ${stop.url}`]),
  ];
  const text = [paragraphs.join('\n\n'), ...buttonText, '', ...closing].join('\n');
  return { subject, html, text };
}

export interface PortalLinkEmailInput {
  readonly language: Locale;
  readonly firstName: string;
  readonly schoolName: string;
  readonly className: string;
  /** The full portal address, on the configured site. */
  readonly url: string;
}

/** Sends a family their read-only portal link. */
export function portalLinkEmail(input: PortalLinkEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const names = { name: input.firstName, school: input.schoolName, className: input.className };
  return render({
    locale: input.language,
    subject: t('emails.portalSubject', names),
    paragraphs: [t('emails.portalHello'), t('emails.portalBody', names)],
    button: { label: t('emails.portalButton'), url: input.url },
    footer: [t('emails.portalReadOnly')],
    signed: true,
    site,
  });
}

export interface ConsentReminderEmailInput {
  readonly language: Locale;
  readonly firstName: string;
  readonly schoolName: string;
  /** The request's title, as the school wrote it. */
  readonly title: string;
  /** A fresh portal address: the family's earlier link stopped working. */
  readonly url: string;
}

/** Reminds a family to answer a consent request, with a new link to their portal. */
export function consentReminderEmail(input: ConsentReminderEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('consent.emailSubject', { title: input.title }),
    paragraphs: [
      t('consent.emailHello'),
      t('consent.emailBody', {
        school: input.schoolName,
        name: input.firstName,
        title: input.title,
      }),
    ],
    button: { label: t('consent.emailButton'), url: input.url },
    footer: [t('consent.emailNewLink')],
    signed: true,
    site,
  });
}

/** Reminds a family to read and sign a progress report, with a new link to their portal. */
export function progressReminderEmail(input: ConsentReminderEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('progress.emailSubject', { title: input.title }),
    paragraphs: [
      t('consent.emailHello'),
      t('progress.emailBody', {
        school: input.schoolName,
        name: input.firstName,
        title: input.title,
      }),
    ],
    button: { label: t('progress.emailButton'), url: input.url },
    footer: [t('consent.emailNewLink')],
    signed: true,
    site,
  });
}

export interface TrialReminderEmailInput {
  readonly language: Locale;
  readonly name: string;
  readonly daysLeft: number;
  readonly billingUrl: string;
}

/** Tells the account owner their trial is ending, with a link to choose a plan. */
export function trialReminderEmail(input: TrialReminderEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const lastDay = input.daysLeft <= 1;
  const days = { days: input.daysLeft };
  return render({
    locale: input.language,
    subject: lastDay ? t('emails.trialSubjectLastDay') : t('emails.trialSubject', days),
    paragraphs: [
      t('emails.trialHello', { name: input.name }),
      lastDay ? t('emails.trialBodyLastDay') : t('emails.trialBody', days),
    ],
    button: { label: t('emails.trialButton'), url: input.billingUrl },
    footer: [],
    signed: true,
    site,
  });
}

export interface BusinessBriefEmailInput {
  readonly language: Locale;
  /** YYYY-MM-DD. */
  readonly day: string;
  readonly summary: string;
  readonly actions: readonly { readonly title: string; readonly why: string }[];
  readonly url: string;
}

/** The business assistant's morning brief, for a super admin. */
export function businessBriefEmail(input: BusinessBriefEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('businessAssistant.emailSubject', { day: input.day }),
    paragraphs: [
      t('businessAssistant.emailIntro'),
      input.summary,
      [
        t('businessAssistant.emailActions'),
        ...input.actions.map((action) => `• ${action.title}: ${action.why}`),
      ].join('\n'),
    ],
    button: { label: t('businessAssistant.emailButton'), url: input.url },
    footer: [],
    signed: false,
    site,
  });
}

export interface WeeklyHealthEmailInput {
  readonly language: Locale;
  readonly report: {
    /** YYYY-MM-DD, the Monday. */
    readonly week: string;
    readonly numbers: {
      readonly income: {
        readonly grossCents: number;
        readonly feeCents: number;
        readonly refundCents: number;
      } | null;
      readonly claudeCents: number | null;
      readonly bunnyCents: number | null;
    } | null;
    readonly fixedWeeklyCents: number;
    readonly leftOverCents: number;
    readonly complete: boolean;
    readonly weekBefore: { readonly leftOverCents: number } | null;
    readonly monthlyRecurringCents: number;
    readonly payingSubscriptions: number;
    readonly signups: readonly { readonly channel: string | null; readonly count: number }[];
  };
  /** The business assistant's notes; none leaves the section out. */
  readonly notes: readonly string[];
  readonly url: string;
}

/** Monday's email to the founder: last week's money, sign-ups by channel, and the AI's notes. */
export function weeklyHealthEmail(input: WeeklyHealthEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const { report } = input;
  const usd = new Intl.NumberFormat(input.language, { style: 'currency', currency: 'USD' });
  const money = (cents: number | null | undefined) =>
    cents === null || cents === undefined ? t('health.emailNotKnown') : usd.format(cents / 100);
  const income = report.numbers?.income ?? null;
  const kept = income === null ? null : income.grossCents - income.feeCents - income.refundCents;
  const rows = [
    `${t('health.paid')}: ${money(income?.grossCents)}`,
    `${t('health.fees')}: ${money(income?.feeCents)}`,
    `${t('health.refunds')}: ${money(income?.refundCents)}`,
    `${t('health.kept')}: ${money(kept)}`,
    `${t('health.claude')}: ${money(report.numbers?.claudeCents)}`,
    `${t('health.bunny')}: ${money(report.numbers?.bunnyCents)}`,
    `${t('health.fixed')}: ${money(report.fixedWeeklyCents)}`,
    `${t('health.profit')}: ${money(report.leftOverCents)}${report.complete ? '' : ' *'}`,
  ];
  const channel = (name: string | null) =>
    name === null ? t('health.channelUnknown') : t(`marketing.leads.channel_${name}` as MessageKey);
  const signups =
    report.signups.length === 0
      ? t('health.noSignups')
      : [
          t('health.emailSignups'),
          ...report.signups.map((c) => `• ${channel(c.channel)}: ${String(c.count)}`),
        ].join('\n');
  return render({
    locale: input.language,
    subject: t('health.emailSubject', { week: report.week }),
    paragraphs: [
      t('health.emailIntro'),
      rows.join('\n'),
      ...(report.complete ? [] : [t('health.profitIncomplete')]),
      ...(report.weekBefore === null
        ? []
        : [t('health.emailWeekBefore', { amount: money(report.weekBefore.leftOverCents) })]),
      t('health.recurring', {
        amount: money(report.monthlyRecurringCents),
        count: report.payingSubscriptions,
      }),
      signups,
      ...(input.notes.length === 0
        ? []
        : [[t('health.emailNotes'), ...input.notes.map((note) => `• ${note}`)].join('\n')]),
    ],
    button: { label: t('health.emailButton'), url: input.url },
    footer: [],
    signed: false,
    site,
  });
}

export interface WeeklyUpdateEmailInput {
  readonly language: Locale;
  readonly subject: string;
  /** The teacher's approved text; blank lines separate paragraphs. */
  readonly body: string;
  readonly schoolName: string;
}

/** The teacher's weekly update to families, sent as they approved it. */
export function weeklyUpdateEmail(input: WeeklyUpdateEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: input.subject,
    paragraphs: input.body.split(/\n\s*\n/u).map((block) => block.trim()),
    button: null,
    footer: [t('emails.weeklySentBy', { school: input.schoolName })],
    signed: false,
    site,
  });
}

export interface AnnouncementEmailInput {
  readonly language: Locale;
  readonly title: string;
  /** The post as written; blank lines separate paragraphs. */
  readonly body: string;
  readonly schoolName: string;
  /** Null for a whole-school post. */
  readonly className: string | null;
}

/** A school or class announcement to families, as it was posted. */
export function announcementEmail(input: AnnouncementEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const school = input.schoolName;
  return render({
    locale: input.language,
    subject: input.title,
    paragraphs: [input.title, ...input.body.split(/\n\s*\n/u).map((block) => block.trim())],
    button: null,
    footer: [
      input.className === null
        ? t('schoolNews.emailSchoolFooter', { school })
        : t('schoolNews.emailClassFooter', { school, className: input.className }),
    ],
    signed: false,
    site,
  });
}

export interface ApplicationReceivedInput {
  readonly language: Locale;
  readonly schoolName: string;
}

/** Tells a family the school received their application; never what it says. */
export function applicationReceivedEmail(input: ApplicationReceivedInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('admissions.emailReceivedSubject', { school: input.schoolName }),
    paragraphs: [t('admissions.emailReceivedBody', { school: input.schoolName })],
    button: null,
    footer: [],
    signed: false,
    site,
  });
}

export interface ApplicationNoticeInput {
  readonly language: Locale;
  readonly schoolName: string;
  readonly url: string;
}

/** Tells whoever runs the school a new application arrived, with where to read it. */
export function applicationNoticeEmail(input: ApplicationNoticeInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('admissions.emailNoticeSubject', { school: input.schoolName }),
    paragraphs: [t('admissions.emailNoticeBody')],
    button: { label: t('admissions.emailNoticeButton'), url: input.url },
    footer: [],
    signed: false,
    site,
  });
}

export interface FamilyMessageNoticeInput {
  readonly language: Locale;
  readonly className: string;
  /** Where the teacher reads the conversation (after signing in). */
  readonly url: string;
}

/** A family wrote to a teacher. The message stays in the app: the email only says where. */
export function familyMessageNoticeEmail(input: FamilyMessageNoticeInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('familyMessages.emailTeacherSubject', { className: input.className }),
    paragraphs: [t('familyMessages.emailTeacherBody', { className: input.className })],
    button: { label: t('familyMessages.emailTeacherButton'), url: input.url },
    footer: [t('familyMessages.emailPrivacy')],
    signed: false,
    site,
  });
}

export interface FamilyReplyNoticeInput {
  readonly language: Locale;
  readonly schoolName: string;
  readonly className: string;
}

/** The teacher replied. The family reads it in their portal; their link is never in an email. */
export function familyReplyNoticeEmail(input: FamilyReplyNoticeInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('familyMessages.emailFamilySubject', { school: input.schoolName }),
    paragraphs: [t('familyMessages.emailFamilyBody', { className: input.className })],
    button: null,
    footer: [t('familyMessages.emailPrivacy')],
    signed: false,
    site,
  });
}

export interface SetPasswordEmailInput {
  readonly language: Locale;
  readonly name: string;
  /** The one-time link, with its secret in the #hash. */
  readonly url: string;
  readonly purpose: 'welcome' | 'reset';
}

/** A one-time link to choose a password: for a new account, or a reset the person asked for. */
export function setPasswordEmail(input: SetPasswordEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const welcome = input.purpose === 'welcome';
  return render({
    locale: input.language,
    subject: welcome ? t('emails.welcomeSubject') : t('emails.resetSubject'),
    paragraphs: [
      t('emails.trialHello', { name: input.name }),
      welcome ? t('emails.welcomeBody') : t('emails.resetBody'),
    ],
    button: {
      label: welcome ? t('emails.welcomeButton') : t('emails.resetButton'),
      url: input.url,
    },
    footer: [t('emails.passwordLinkExpires')],
    signed: true,
    site,
  });
}

export interface ConfirmEmailInput {
  readonly language: Locale;
  readonly name: string;
  /** The one-time link, with its secret in the #hash. */
  readonly url: string;
}

/** A one-time link to confirm a new account's email address; the AI tools wait for it. */
export function confirmEmailEmail(input: ConfirmEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  return render({
    locale: input.language,
    subject: t('emails.confirmSubject'),
    paragraphs: [t('emails.trialHello', { name: input.name }), t('emails.confirmBody')],
    button: { label: t('emails.confirmButton'), url: input.url },
    footer: [t('emails.passwordLinkExpires')],
    signed: true,
    site,
  });
}

export interface SchoolDeletionEmailInput {
  readonly language: Locale;
  readonly name: string;
  readonly schoolName: string;
  readonly deleteAfter: Date;
  readonly settingsUrl: string;
}

/** Confirms a request to delete all of a school's data: the date, and where to cancel it. */
export function schoolDeletionEmail(input: SchoolDeletionEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const date = new Intl.DateTimeFormat(input.language, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(input.deleteAfter);
  return render({
    locale: input.language,
    subject: t('emails.deletionSubject', { date }),
    paragraphs: [
      t('emails.trialHello', { name: input.name }),
      t('emails.deletionBody', { school: input.schoolName, date }),
      t('emails.deletionNotYou'),
    ],
    button: { label: t('emails.deletionButton'), url: input.settingsUrl },
    footer: [],
    signed: true,
    site,
  });
}

export interface LeadNoticeInput {
  readonly lead: {
    readonly name: string;
    readonly email: string;
    readonly organization: string | null;
    readonly role: string;
    readonly phone: string | null;
    readonly interest: string;
    readonly source: string;
    readonly message: string | null;
    readonly page: string | null;
    readonly score: string;
  };
}

/** Tells the TeacherHubPro team about a high-priority lead, in English. */
export function leadNoticeEmail({ lead }: LeadNoticeInput, site = ''): EmailContent {
  const t = createTranslator('en');
  const lines = [
    `${t('emails.leadName')}: ${lead.name}`,
    `${t('emails.leadEmail')}: ${lead.email}`,
    `${t('emails.leadOrganization')}: ${lead.organization ?? '-'}`,
    `${t('emails.leadRole')}: ${lead.role}`,
    `${t('emails.leadPhone')}: ${lead.phone ?? '-'}`,
    `${t('emails.leadInterest')}: ${lead.interest}`,
    `${t('emails.leadSource')}: ${lead.source} · ${lead.page ?? '-'}`,
  ];
  return render({
    locale: 'en',
    subject: t('emails.leadSubject', { name: lead.name, score: lead.score }),
    paragraphs: [lines.join('\n'), ...(lead.message === null ? [] : [lead.message])],
    button: null,
    footer: [],
    signed: true,
    site,
  });
}

export type FollowUpEmailKind =
  'lead_thanks' | 'lead_follow_up' | 'welcome' | 'trial_check_in' | 'after_trial';

export interface FollowUpEmailInput {
  readonly kind: FollowUpEmailKind;
  readonly language: Locale;
  readonly firstName: string;
  readonly trialDays: number;
  readonly links: {
    readonly demo: string;
    readonly freeTools: string;
    readonly pricing: string;
    readonly signup: string;
    readonly help: string;
    readonly billing: string;
    readonly login: string;
    readonly resources: string;
    readonly privacy: string;
  };
  readonly prices: {
    readonly monthly: string;
    readonly yearly: string;
    readonly school: string;
    readonly schoolMinimum: number;
    readonly district: string;
    readonly districtMinimum: number;
  };
  readonly unsubscribeUrl: string | null;
}

/** An automatic email to a lead or a new account (text the owner approved), signed by the founder. */
export function followUpEmail(input: FollowUpEmailInput, site = ''): EmailContent {
  const t = createTranslator(input.language);
  const { links } = input;
  const name = { name: input.firstName };
  const days = { days: input.trialDays };
  const content: Record<FollowUpEmailKind, { subject: string; paragraphs: string[] }> = {
    lead_thanks: {
      subject: t('followUps.leadThanksSubject'),
      paragraphs: [
        t('followUps.leadThanksBody'),
        t('followUps.leadThanksLinks', links),
        t('followUps.leadThanksClose'),
      ],
    },
    lead_follow_up: {
      subject: t('followUps.leadFollowUpSubject'),
      paragraphs: [
        t('followUps.leadFollowUpBody'),
        t('followUps.leadFollowUpTrial', { ...days, signup: links.signup }),
      ],
    },
    welcome: {
      subject: t('followUps.welcomeSubject', name),
      paragraphs: [
        t('followUps.welcomeIntro'),
        t('followUps.welcomeTrial', days),
        t('followUps.welcomeFeatures'),
        t('followUps.welcomeLinks', links),
        t('followUps.welcomeSchools', { ...input.prices, pricing: links.pricing }),
        t('followUps.welcomeWalkthrough'),
        t('followUps.welcomeThanks'),
      ],
    },
    trial_check_in: {
      subject: t('followUps.checkInSubject'),
      paragraphs: [t('followUps.checkInBody'), t('followUps.checkInHelp', { help: links.help })],
    },
    after_trial: {
      subject: t('followUps.afterTrialSubject'),
      paragraphs: [
        t('followUps.afterTrialBody'),
        t('followUps.afterTrialPlan', { billing: links.billing }),
      ],
    },
  };
  const { subject, paragraphs } = content[input.kind];
  return render({
    locale: input.language,
    subject,
    // The welcome is the founder's own letter to every educator; the others greet by name.
    paragraphs: [
      input.kind === 'welcome' ? t('followUps.welcomeHello') : t('followUps.hello', name),
      ...paragraphs,
    ],
    button: null,
    footer: [],
    signed: 'founder',
    linkify: true,
    ...(input.unsubscribeUrl === null
      ? {}
      : {
          unsubscribe: {
            line: t('followUps.unsubscribeLine'),
            label: t('followUps.unsubscribeLink'),
            url: input.unsubscribeUrl,
          },
        }),
    site,
  });
}

export interface InboxReplyEmailInput {
  readonly language: Locale;
  readonly subject: string;
  /** The founder's reply, as written: paragraphs separated by blank lines. */
  readonly body: string;
}

/** The founder's own reply to a lead's or customer's email, ending with the founder's signature. */
export function inboxReplyEmail(input: InboxReplyEmailInput, site = ''): EmailContent {
  const paragraphs = input.body
    .replace(/\r\n?/gu, '\n')
    .split(/\n\s*\n/u)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '');
  return render({
    locale: input.language,
    subject: input.subject,
    paragraphs,
    button: null,
    footer: [],
    signed: 'founder',
    linkify: true,
    site,
  });
}

/** Every email, branded with the logo and a link to `site` (the app's address, or '' for none). */
export function emailTemplates(site: string) {
  return {
    portalLink: (input: PortalLinkEmailInput) => portalLinkEmail(input, site),
    consentReminder: (input: ConsentReminderEmailInput) => consentReminderEmail(input, site),
    progressReminder: (input: ConsentReminderEmailInput) => progressReminderEmail(input, site),
    trialReminder: (input: TrialReminderEmailInput) => trialReminderEmail(input, site),
    weeklyUpdate: (input: WeeklyUpdateEmailInput) => weeklyUpdateEmail(input, site),
    announcement: (input: AnnouncementEmailInput) => announcementEmail(input, site),
    applicationReceived: (input: ApplicationReceivedInput) => applicationReceivedEmail(input, site),
    applicationNotice: (input: ApplicationNoticeInput) => applicationNoticeEmail(input, site),
    familyMessageNotice: (input: FamilyMessageNoticeInput) => familyMessageNoticeEmail(input, site),
    familyReplyNotice: (input: FamilyReplyNoticeInput) => familyReplyNoticeEmail(input, site),
    setPassword: (input: SetPasswordEmailInput) => setPasswordEmail(input, site),
    confirmEmail: (input: ConfirmEmailInput) => confirmEmailEmail(input, site),
    schoolDeletionRequested: (input: SchoolDeletionEmailInput) => schoolDeletionEmail(input, site),
    leadNotice: (input: LeadNoticeInput) => leadNoticeEmail(input, site),
    businessBrief: (input: BusinessBriefEmailInput) => businessBriefEmail(input, site),
    weeklyHealth: (input: WeeklyHealthEmailInput) => weeklyHealthEmail(input, site),
    followUp: (input: FollowUpEmailInput) => followUpEmail(input, site),
    inboxReply: (input: InboxReplyEmailInput) => inboxReplyEmail(input, site),
  };
}
