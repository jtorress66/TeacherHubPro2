import type { SampleSchoolMessages } from './marketing-types.ts';

// « Essayer maintenant » : l'école d'exemple d'un visiteur, en français.
export const sampleSchoolFr: SampleSchoolMessages = {
  sampleSchool: {
    navLink: 'Essayer maintenant',
    tryButton: 'Essayer une école d’exemple (sans inscription)',
    schoolName: 'École Riverside',
    teacherName: 'Enseignante d’exemple',
    metaTitle: 'Essayez TeacherHubPro maintenant, sans inscription',
    metaDescription:
      'Ouvrez une école d’exemple avec une classe inventée et utilisez toutes les fonctions de TeacherHubPro pendant 24 heures. Sans inscription, sans carte.',
    title: 'Essayez TeacherHubPro maintenant, sans inscription',
    intro:
      'Ouvrez une école d’exemple qui contient déjà une classe inventée : des élèves, une semaine de présences, des notes, le plan de cours de la semaine, un quiz à corriger et un jeu en direct.',
    pointHours:
      'Elle reste ouverte {hours} heures. Ensuite, elle est supprimée avec tout son contenu.',
    pointAi:
      'Elle comprend {tries} vrais essais d’IA : un plan de cours, une fiche d’exercices, un jeu et plus encore. Une semaine préparée en utilise {prep}.',
    pointOff:
      'Les e-mails, les paiements et les connexions à d’autres applications sont désactivés.',
    pointPrivate: 'Merci de ne pas saisir de vraies informations sur des élèves.',
    signedInNote:
      'Vous êtes connecté. Ouvrir une école d’exemple vous déconnecte d’abord de votre compte.',
    start: 'Ouvrir mon école d’exemple',
    endedTitle: 'Votre école d’exemple est terminée',
    endedText:
      'Elle a été supprimée avec tout son contenu. Vous pouvez en ouvrir une autre, ou commencer votre essai gratuit pour utiliser TeacherHubPro avec vos propres classes.',
    barLabel: 'École d’exemple',
    barEnds: 'Se termine dans {hours} h.',
    barEndsSoon: 'Se termine dans moins d’une heure.',
    barTries: 'Il reste {left} essais d’IA sur {total}.',
    barPrivate: 'Merci de ne pas saisir de vraies informations sur des élèves.',
    barTrial: 'Commencer mon essai gratuit',
    locked:
      'Disponible dans votre essai gratuit. Une école d’exemple n’envoie pas d’e-mails, ne prend pas de paiements et ne se connecte pas à d’autres applications.',
    superAdmin: 'École d’exemple · se termine le {date} · {used} essais d’IA utilisés sur {total}',
  },
};
