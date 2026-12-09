import type { BriefAction, FollowUpKind, Language, Lead } from '@thp/domain';
import type { WeeklyHealthReport } from '../business/health.ts';

export interface MailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

/** The wording of each email, in a language; the texts live with the other translations. */
export interface MailTemplates {
  portalLink(input: {
    readonly language: Language;
    readonly firstName: string;
    readonly schoolName: string;
    readonly className: string;
    readonly url: string;
  }): MailContent;
  /** Reminds a family to answer a consent request, with a fresh link to their portal. */
  consentReminder(input: {
    readonly language: Language;
    readonly firstName: string;
    readonly schoolName: string;
    readonly title: string;
    readonly url: string;
  }): MailContent;
  progressReminder(input: {
    readonly language: Language;
    readonly firstName: string;
    readonly schoolName: string;
    readonly title: string;
    readonly url: string;
  }): MailContent;
  trialReminder(input: {
    readonly language: Language;
    readonly name: string;
    readonly daysLeft: number;
    readonly billingUrl: string;
  }): MailContent;
  /** A one-time link to choose a password: for a new account, or a reset. */
  setPassword(input: {
    readonly language: Language;
    readonly name: string;
    readonly url: string;
    readonly purpose: 'welcome' | 'reset';
  }): MailContent;
  /** A one-time link to confirm the email address of a new account. */
  confirmEmail(input: {
    readonly language: Language;
    readonly name: string;
    readonly url: string;
  }): MailContent;
  /** Confirms a request to delete all of a school's data, with the date and where to cancel. */
  schoolDeletionRequested(input: {
    readonly language: Language;
    readonly name: string;
    readonly schoolName: string;
    readonly deleteAfter: Date;
    readonly settingsUrl: string;
  }): MailContent;
  /** The business assistant's morning brief, for a super admin. */
  businessBrief(input: {
    readonly language: Language;
    /** YYYY-MM-DD. */
    readonly day: string;
    readonly summary: string;
    readonly actions: readonly BriefAction[];
    readonly url: string;
  }): MailContent;
  /** Monday's email to the owner: last week's money, sign-ups by channel, and the AI's notes. */
  weeklyHealth(input: {
    readonly language: Language;
    readonly report: WeeklyHealthReport;
    /** The AI's notes; empty when none could be written. */
    readonly notes: readonly string[];
    readonly url: string;
  }): MailContent;
  /** An automatic email to a lead or a new account, signed by the founder. */
  followUp(input: {
    readonly kind: FollowUpKind;
    readonly language: Language;
    readonly firstName: string;
    /** How long the free trial lasts, from the plan catalog. */
    readonly trialDays: number;
    readonly links: FollowUpLinks;
    /** The plan catalog's prices, for the welcome email. */
    readonly prices: FollowUpPrices;
    /** Only check-ins have one. */
    readonly unsubscribeUrl: string | null;
  }): MailContent;
  /** The founder's reply to a lead's or customer's email, with the founder's signature. */
  inboxReply(input: {
    readonly language: Language;
    readonly subject: string;
    readonly body: string;
  }): MailContent;
  /** Tells the team about a high-priority lead from the website. */
  leadNotice(input: { readonly lead: Lead }): MailContent;
  /** Tells a family their application arrived; never what it says. */
  applicationReceived(input: {
    readonly language: Language;
    readonly schoolName: string;
  }): MailContent;
  /** Tells whoever runs the school a new application arrived, with where to read it. */
  applicationNotice(input: {
    readonly language: Language;
    readonly schoolName: string;
    readonly url: string;
  }): MailContent;
  /** Tells a teacher a family wrote; never the message itself, only where to read it. */
  familyMessageNotice(input: {
    readonly language: Language;
    readonly className: string;
    readonly url: string;
  }): MailContent;
  /** Tells a family the teacher replied; they read it in their family portal. */
  familyReplyNotice(input: {
    readonly language: Language;
    readonly schoolName: string;
    readonly className: string;
  }): MailContent;
  /** A school or class announcement, as it was posted. */
  announcement(input: {
    readonly language: Language;
    readonly title: string;
    readonly body: string;
    readonly schoolName: string;
    /** Null for a whole-school post. */
    readonly className: string | null;
  }): MailContent;
  /** The teacher's approved weekly update, as they wrote it. */
  weeklyUpdate(input: {
    readonly language: Language;
    readonly subject: string;
    readonly body: string;
    readonly schoolName: string;
  }): MailContent;
}

/** What the local stand-in mailer kept, newest first: for reading mail in development only. */
export interface SentMail {
  readonly id: string;
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly sentAt: Date;
}

export interface SentMailbox {
  list(limit: number): Promise<readonly SentMail[]>;
}

/** The site's pages the automatic emails link to, in the person's language. */
export interface FollowUpLinks {
  readonly demo: string;
  readonly freeTools: string;
  readonly pricing: string;
  readonly signup: string;
  readonly help: string;
  readonly billing: string;
  readonly login: string;
  readonly resources: string;
  readonly privacy: string;
}

/** Plan prices as written in an email (such as "$9.99"), and the seat minimums. */
export interface FollowUpPrices {
  readonly monthly: string;
  readonly yearly: string;
  readonly school: string;
  readonly schoolMinimum: number;
  readonly district: string;
  readonly districtMinimum: number;
}
