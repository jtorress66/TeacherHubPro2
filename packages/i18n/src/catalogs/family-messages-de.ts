import type { FamilyMessagesMessages } from './marketing-types.ts';

// Nachrichten zwischen Familien und Lehrkräften, auf Deutsch.
export const familyMessagesDe: FamilyMessagesMessages = {
  familyMessages: {
    navLink: 'Nachrichten',
    title: 'Nachrichten mit Familien',
    intro:
      'Familien schreiben der Lehrkraft ihres Kindes über ihr Familienportal. Die Lehrkraft der Klasse antwortet hier; die Familie liest die Antwort in ihrem Portal.',
    oversight: 'Die Schulleitung kann diese Nachrichten lesen.',
    noConversations: 'Noch keine Nachrichten von Familien.',
    newCount: '{count} neu',
    conversationTitle: 'Nachrichten: {name}',
    back: 'Zurück zu den Nachrichten',
    readOnly: 'Sie können dieses Gespräch lesen. Nur die Lehrkraft der Klasse antwortet.',
    from_family: 'Familie',
    from_staff: 'Schule',
    newBadge: 'Neu',
    reply: 'Ihre Antwort',
    send: 'Senden',
    sent: 'Gesendet.',
    portalHeading: 'Nachrichten mit der Lehrkraft',
    portalIntro:
      'Schreiben Sie der Lehrkraft Ihres Kindes. Antworten erscheinen hier. Wenn die Schule Ihre E-Mail-Adresse hat, benachrichtigen wir Sie auch per E-Mail.',
    portalNone: 'Noch keine Nachrichten.',
    portalMessage: 'Ihre Nachricht',
    portalSend: 'Senden',
    portalSent: 'Gesendet. Die Antwort der Lehrkraft erscheint hier.',
    portalTooMany:
      'Über diesen Link wurden heute viele Nachrichten gesendet. Bitte versuchen Sie es morgen wieder.',
    emailTeacherSubject: 'Eine Familie der Klasse {className} hat Ihnen geschrieben',
    emailTeacherBody:
      'Eine Familie der Klasse {className} hat Ihnen geschrieben. Die Nachricht bleibt in TeacherHubPro: Melden Sie sich an, um sie zu lesen und zu antworten.',
    emailTeacherButton: 'Nachricht lesen',
    emailFamilySubject: '{school}: Die Lehrkraft hat geantwortet',
    emailFamilyBody:
      'Die Lehrkraft der Klasse {className} hat auf Ihre Nachricht geantwortet. Öffnen Sie den Link zu Ihrem Familienportal, um sie zu lesen.',
    emailPrivacy: 'Zum Schutz der Privatsphäre werden Nachrichten nie per E-Mail verschickt.',
    file: 'nachrichten',
    col_from: 'Von',
    col_author: 'Gesendet von',
    col_message: 'Nachricht',
  },
};
