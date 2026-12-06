import type { Email } from '../shared/email.ts';
import type { Id } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';

// The founder's inbox: emails from leads and customers, forwarded from the team's mailbox. The
// assistant drafts a reply to each; the founder edits and sends it, or dismisses the email. An
// email that may be about a particular student is flagged and never shown to the AI.

export type InboxMessageId = Id<'InboxMessage'>;

/**
 * flagged: may be about a student, so answered by hand, never drafted by AI. waiting: no draft
 * (the AI was unavailable or the month's budget is spent). drafted: a draft waits. replied and
 * dismissed: done.
 */
export const inboxStatuses = ['flagged', 'waiting', 'drafted', 'replied', 'dismissed'] as const;
export type InboxStatus = (typeof inboxStatuses)[number];

/** Who wrote: someone on the Leads list, or someone with an account. */
export const inboxSenders = ['lead', 'customer'] as const;
export type InboxSender = (typeof inboxSenders)[number];

export interface InboxDraft {
  readonly language: Language;
  readonly subject: string;
  readonly body: string;
}

export interface InboxReply {
  readonly language: Language;
  readonly subject: string;
  readonly body: string;
  readonly sentAt: Date;
}

export interface InboxMessage {
  readonly id: InboxMessageId;
  /** The mail provider's id for the received email, so a repeated notice is stored once. */
  readonly providerId: string;
  readonly fromEmail: Email;
  readonly fromName: string;
  readonly sender: InboxSender;
  readonly subject: string;
  /** The new part of the email, as plain text, without the quoted earlier messages. */
  readonly body: string;
  /** The email's Message-ID header, so the reply lands in the same conversation. */
  readonly messageId: string | null;
  readonly receivedAt: Date;
  readonly status: InboxStatus;
  readonly draft: InboxDraft | null;
  readonly reply: InboxReply | null;
  /** When it was replied to or dismissed. */
  readonly closedAt: Date | null;
}

/** The worker's job that reads one received email, keeps it when it matters and drafts a reply. */
export const inboxJobKind = 'inbox.receive';
/** What drafting one reply may cost at most, in millionths of a dollar (about 1 cent). */
export const inboxDraftEstimateMicros = 20_000;
/** Longer emails are cut to this many characters. */
export const maxInboxBodyLength = 8_000;
/** The longest reply that can be sent. */
export const maxInboxReplyLength = 10_000;

export const isOpenInboxMessage = (message: Pick<InboxMessage, 'status'>): boolean =>
  message.status === 'flagged' || message.status === 'waiting' || message.status === 'drafted';

const word = (alternatives: string) => `(?<!\\p{L})(?:${alternatives})(?!\\p{L})`;

const possessives =
  'my|our|his|her|their|mi|mis|su|sus|nuestro|nuestra|nuestros|nuestras|mon|ma|mes|notre|nos|meu|minha|meus|minhas|nosso|nossa|mein|meine|meinem|meinen|meiner|unser|unsere|unserem|unseren|mio|mia|miei|mie|nostro|nostra';
const children =
  'son|daughter|stepson|stepdaughter|grandson|granddaughter|child|kid|hijo|hija|hijos|hijas|nieto|nieta|niño|niña|fils|fille|enfant|filho|filha|criança|sohn|tochter|figlio|figlia|bambino|bambina';
const studentWords =
  'student|estudiante|alumno|alumna|élève|eleve|aluno|aluna|schüler|schülerin|studente|studentessa';

const studentPatterns: readonly RegExp[] = [
  // A parent writing about their own child: "my son", "mi hija", "mein Sohn".
  new RegExp(`${word(possessives)}\\s+${word(children)}`, 'iu'),
  /(?<!\p{L})(?:[Mm]ein|[Mm]einem|[Uu]nser|[Uu]nserem)\s+Kind(?!\p{L})/u,
  // Records about one child.
  new RegExp(word('IEP|PEI'), 'u'),
  new RegExp(
    word(
      '504 plan|plan 504|report card|boletín de notas|boletin de notas|bulletin scolaire|boletim escolar|zeugnis|pagella',
    ),
    'iu',
  ),
  new RegExp(
    word(
      'one of my students|uno de mis estudiantes|una de mis estudiantes|uno de mis alumnos|una de mis alumnas|un de mes élèves|une de mes élèves|um dos meus alunos|uma das minhas alunas|einer meiner schüler|eine meiner schülerinnen|uno dei miei studenti|una delle mie studentesse',
    ),
    'iu',
  ),
  /儿子|女儿|孩子|我的学生|学生叫|名叫/u,
];

/**
 * Whether an email may be about a particular student (a minor): a parent's own child, a named
 * student, or a child's records. Such an email is never sent to the AI. It errs on the side of
 * flagging; general talk about "my students" or "children" is not flagged.
 */
export function mentionsAStudent(text: string): boolean {
  return studentPatterns.some((pattern) => pattern.test(text)) || namedStudent(text);
}

/**
 * A student named: "the student Maria", "el estudiante Carlos"; the keyword in any case, the
 * word after it capitalised.
 */
function namedStudent(text: string): boolean {
  const keyword = new RegExp(
    `${word(studentWords)}\\s+(?:named\\s+|llamad[oa]\\s+)?(\\p{L}+)`,
    'giu',
  );
  return [...text.matchAll(keyword)].some((match) => /^\p{Lu}/u.test(match[1] ?? ''));
}

const privacyPattern = new RegExp(
  word(
    'privacy|private data|personal data|personal information|delete my data|delete my account|data deletion|ferpa|coppa|gdpr|privacidad|datos personales|borrar mis datos|eliminar mis datos|eliminar mi cuenta|borrar mi cuenta|confidentialité|données personnelles|supprimer mes données|supprimer mon compte|rgpd|privacidade|dados pessoais|excluir meus dados|apagar meus dados|excluir minha conta|lgpd|datenschutz|personenbezogene daten|meine daten löschen|konto löschen|dsgvo|dati personali|cancellare i miei dati|eliminare il mio account',
  ),
  'iu',
);
const refundPattern = new RegExp(
  word(
    "refund|refunded|chargeback|money back|charged twice|cancel my subscription|cancel my account|cancel the subscription|reembolso|devolución del dinero|cobraron dos veces|cancelar mi suscripción|cancelar la suscripción|remboursement|annuler mon abonnement|cancelar minha assinatura|cancelar a assinatura|rückerstattung|erstattung|abo kündigen|abonnement kündigen|rimborso|annullare l'abbonamento|disdire l'abbonamento",
  ),
  'iu',
);

/**
 * Why an email must be answered by the founder himself, never drafted by the AI: it may be about
 * a student, it asks about privacy or personal data, or it asks for a refund or to cancel.
 */
export function personalReplyReason(text: string): 'student' | 'privacy' | 'refund' | null {
  if (mentionsAStudent(text)) return 'student';
  if (privacyPattern.test(text) || /隐私|个人数据|删除我的数据|删除账户/u.test(text))
    return 'privacy';
  if (refundPattern.test(text) || /退款|取消订阅/u.test(text)) return 'refund';
  return null;
}

const quoteHeaders: readonly RegExp[] = [
  /^On .+wrote:\s*$/u,
  /^El .+escribió:\s*$/u,
  /^Le .+a écrit\s*:\s*$/u,
  /^Em .+escreveu:\s*$/u,
  /^Am .+schrieb .*:\s*$/u,
  /^Il .+ha scritto:\s*$/u,
  /^-{2,}\s*(Original Message|Mensaje original|Message d'origine|Mensagem original|Ursprüngliche Nachricht|Messaggio originale)\s*-{2,}\s*$/iu,
  /^>/u,
];

/** The new part of an email: everything before the quoted earlier messages, trimmed. */
export function withoutQuotedReply(text: string): string {
  const lines = text.replace(/\r\n?/gu, '\n').split('\n');
  const cut = lines.findIndex((line) => quoteHeaders.some((header) => header.test(line.trim())));
  return (cut === -1 ? lines : lines.slice(0, cut)).join('\n').trim();
}

const addressPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;

/** "Ana Ruiz <ana@school.edu>" read as a name and an address; null when there is no address. */
export function parseMailbox(raw: string): { readonly name: string; readonly email: Email } | null {
  const trimmed = raw.trim();
  const angled = /^(.*)<([^<>]+)>\s*$/u.exec(trimmed);
  const address = (angled?.[2] ?? trimmed).trim().toLowerCase();
  if (!addressPattern.test(address)) return null;
  const name = (angled?.[1] ?? '')
    .trim()
    .replace(/^"(.*)"$/u, '$1')
    .trim();
  return { name, email: address as Email };
}

/** The subject of a reply: the email's subject with "Re:" in front, once. */
export function replySubject(subject: string): string {
  const trimmed = subject.trim();
  if (trimmed === '') return 'Re: TeacherHubPro';
  return /^(re|aw|rv|r|sv|res|antw)\s*:/iu.test(trimmed) ? trimmed : `Re: ${trimmed}`;
}
