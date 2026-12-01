import type { FamilyMessagesMessages } from './marketing-types.ts';

// Messages entre les familles et les enseignants, en français.
export const familyMessagesFr: FamilyMessagesMessages = {
  familyMessages: {
    navLink: 'Messages',
    title: 'Messages avec les familles',
    intro:
      'Les familles écrivent à l’enseignant(e) de leur enfant depuis leur portail famille. L’enseignant(e) de la classe répond ici, et la famille lit la réponse dans son portail.',
    oversight: 'La direction de l’école peut lire ces messages.',
    noConversations: 'Aucun message de famille pour l’instant.',
    newCount: '{count} nouveaux',
    conversationTitle: 'Messages : {name}',
    back: 'Retour aux messages',
    readOnly: 'Vous pouvez lire cette conversation. Seul(e) l’enseignant(e) de la classe répond.',
    from_family: 'Famille',
    from_staff: 'École',
    newBadge: 'Nouveau',
    reply: 'Votre réponse',
    send: 'Envoyer',
    sent: 'Envoyé.',
    portalHeading: 'Messages avec l’enseignant(e)',
    portalIntro:
      'Écrivez à l’enseignant(e) de votre enfant. Les réponses s’affichent ici. Si l’école a votre adresse e-mail, nous vous prévenons aussi par e-mail à chaque réponse.',
    portalNone: 'Aucun message pour l’instant.',
    portalMessage: 'Votre message',
    portalSend: 'Envoyer',
    portalSent: 'Envoyé. La réponse de l’enseignant(e) s’affichera ici.',
    portalTooMany:
      'Beaucoup de messages ont été envoyés depuis ce lien aujourd’hui. Veuillez réessayer demain.',
    emailTeacherSubject: 'Une famille de {className} vous a écrit',
    emailTeacherBody:
      'Une famille de {className} vous a écrit. Le message reste dans TeacherHubPro : connectez-vous pour le lire et répondre.',
    emailTeacherButton: 'Lire le message',
    emailFamilySubject: '{school} : l’enseignant(e) a répondu',
    emailFamilyBody:
      'L’enseignant(e) de {className} a répondu à votre message. Ouvrez le lien de votre portail famille pour le lire.',
    emailPrivacy: 'Par souci de confidentialité, les messages ne sont jamais envoyés par e-mail.',
    file: 'messages',
    col_from: 'De',
    col_author: 'Envoyé par',
    col_message: 'Message',
  },
};
