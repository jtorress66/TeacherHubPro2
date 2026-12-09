import { err, ok, type Result } from '@thp/domain';
import type { MailContent, MailMessage, Mailer, MailerError, MailTemplates } from '@thp/ports';

/** Keeps sent mail in an outbox instead of sending it. */
export class FakeMailer implements Mailer {
  readonly outbox: MailMessage[] = [];

  constructor(private readonly options: { readonly reject?: boolean } = {}) {}

  send(message: MailMessage): Promise<Result<{ readonly messageId: string }, MailerError>> {
    if (this.options.reject === true) return Promise.resolve(err({ code: 'rejected' }));
    this.outbox.push(message);
    return Promise.resolve(ok({ messageId: `message-${String(this.outbox.length)}` }));
  }
}

/** Plain, predictable wording, so tests can read what was sent. */
export const fakeMailTemplates: MailTemplates = {
  portalLink: (input): MailContent => ({
    subject: `[${input.language}] ${input.firstName} at ${input.schoolName}`,
    html: `<a href="${input.url}">${input.className}</a>`,
    text: `${input.className}: ${input.url}`,
  }),
  consentReminder: (input): MailContent => ({
    subject: `[${input.language}] ${input.title} · ${input.firstName}`,
    html: `<a href="${input.url}">${input.schoolName}</a>`,
    text: `${input.schoolName}: ${input.url}`,
  }),
  progressReminder: (input): MailContent => ({
    subject: `[${input.language}] progress ${input.title} · ${input.firstName}`,
    html: `<a href="${input.url}">${input.schoolName}</a>`,
    text: `${input.schoolName}: ${input.url}`,
  }),
  trialReminder: (input): MailContent => ({
    subject: `[${input.language}] ${String(input.daysLeft)} days left`,
    html: `<a href="${input.billingUrl}">${input.name}</a>`,
    text: `${input.name}: ${input.billingUrl}`,
  }),
  businessBrief: (input): MailContent => ({
    subject: `[${input.language}] brief ${input.day}`,
    html: `<p>${input.summary}</p>`,
    text: [input.summary, ...input.actions.map((a) => a.title), input.url].join('\n'),
  }),
  weeklyHealth: (input): MailContent => ({
    subject: `[${input.language}] weekly numbers ${input.report.week}`,
    html: `<p>${String(input.report.leftOverCents)}</p>`,
    text: [`left over ${String(input.report.leftOverCents)}`, ...input.notes, input.url].join('\n'),
  }),
  inboxReply: (input): MailContent => ({
    subject: input.subject,
    html: `<p>[${input.language}] ${input.body}</p>`,
    text: `[${input.language}] ${input.body}`,
  }),
  followUp: (input): MailContent => ({
    subject: `[${input.language}] ${input.kind} ${input.firstName}`,
    html: `<p>${input.kind}</p>`,
    text: [
      input.kind,
      input.firstName,
      input.links.demo,
      input.links.freeTools,
      input.links.pricing,
      input.links.signup,
      input.links.help,
      input.links.billing,
      input.links.login,
      input.links.resources,
      input.links.privacy,
      `${input.prices.monthly} ${input.prices.yearly} ${input.prices.school}/${String(input.prices.schoolMinimum)} ${input.prices.district}/${String(input.prices.districtMinimum)}`,
      input.unsubscribeUrl ?? '',
    ]
      .join('\n')
      .trim(),
  }),
  leadNotice: ({ lead }): MailContent => ({
    subject: `Lead: ${lead.name}`,
    html: `<p>${lead.email}</p>`,
    text: `${lead.name} <${lead.email}> ${lead.score}`,
  }),
  setPassword: (input): MailContent => ({
    subject: `[${input.language}] ${input.purpose} ${input.name}`,
    html: `<a href="${input.url}">${input.name}</a>`,
    text: `${input.purpose}: ${input.url}`,
  }),
  confirmEmail: (input): MailContent => ({
    subject: `[${input.language}] confirm ${input.name}`,
    html: `<a href="${input.url}">${input.name}</a>`,
    text: `confirm: ${input.url}`,
  }),
  schoolDeletionRequested: (input): MailContent => ({
    subject: `[${input.language}] ${input.schoolName} deletion on ${input.deleteAfter.toISOString().slice(0, 10)}`,
    html: `<a href="${input.settingsUrl}">${input.name}</a>`,
    text: `${input.name}: ${input.settingsUrl}`,
  }),
  applicationReceived: (input): MailContent => ({
    subject: `[${input.language}] received`,
    html: `<p>${input.schoolName}</p>`,
    text: input.schoolName,
  }),
  applicationNotice: (input): MailContent => ({
    subject: `[${input.language}] notice`,
    html: `<p>${input.schoolName} ${input.url}</p>`,
    text: `${input.schoolName} ${input.url}`,
  }),
  familyMessageNotice: (input): MailContent => ({
    subject: `[${input.language}] message`,
    html: `<p>${input.className} ${input.url}</p>`,
    text: `${input.className} ${input.url}`,
  }),
  familyReplyNotice: (input): MailContent => ({
    subject: `[${input.language}] reply`,
    html: `<p>${input.className} ${input.schoolName}</p>`,
    text: `${input.className} ${input.schoolName}`,
  }),
  announcement: (input): MailContent => ({
    subject: `[${input.language}] ${input.title}`,
    html: `<p>${input.body}</p>`,
    text: `${input.body}
${input.className ?? ''} ${input.schoolName}`,
  }),
  weeklyUpdate: (input): MailContent => ({
    subject: `[${input.language}] ${input.subject}`,
    html: `<p>${input.body}</p>`,
    text: `${input.body}
${input.schoolName}`,
  }),
};
