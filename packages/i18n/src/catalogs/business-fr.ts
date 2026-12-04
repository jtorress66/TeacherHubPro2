import type { BusinessMessages } from './marketing-types.ts';

export const businessFr: BusinessMessages = {
  businessAssistant: {
    nav: 'Assistant d’entreprise',
    title: 'Assistant d’entreprise',
    intro:
      'Chaque matin après 7 h (heure de Porto Rico), l’assistant rédige un bref résumé à partir des chiffres de la plateforme et vous l’envoie par e-mail. Il suggère seulement ; vous décidez. Il ne lit jamais d’informations sur les élèves.',
    spend: 'IA dépensée ce mois-ci : {spent} sur {cap}',
    writeNow: 'Rédiger le résumé du jour maintenant',
    requested:
      'Demande envoyée. Le résumé apparaîtra ici dans quelques minutes ; actualisez la page.',
    exists: 'Le résumé du jour est déjà rédigé ou en cours.',
    overBudget: 'Le budget IA du mois est épuisé. Les résumés reprennent le mois prochain.',
    none: 'Aucun résumé pour l’instant. Le premier est rédigé après 7 h.',
    today: 'Aujourd’hui',
    status_requested: 'Demandé : il sera rédigé dans les prochaines minutes.',
    status_writing: 'Rédaction en cours…',
    status_failed: 'Ce résumé n’a pas pu être rédigé. Vous pouvez le demander à nouveau.',
    actions: 'Actions suggérées',
    open: 'Ouvrir {page}',
    target_leads: 'Prospects',
    target_schools: 'Écoles',
    target_users: 'Utilisateurs',
    target_blog: 'Articles du blog',
    cost: 'Coût IA : {cost}',
    history: 'Résumés précédents',
    emailSubject: 'Votre résumé matinal TeacherHubPro, {day}',
    emailIntro:
      'Voici le résumé du jour de votre assistant d’entreprise. Il suggère seulement ; vous décidez.',
    emailActions: 'Actions suggérées :',
    emailButton: 'Ouvrir l’Assistant d’entreprise',
  },
};
