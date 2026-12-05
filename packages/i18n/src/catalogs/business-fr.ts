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
    target_seo: 'Recherche (SEO)',
    cost: 'Coût IA : {cost}',
    history: 'Résumés précédents',
    emailSubject: 'Votre résumé matinal TeacherHubPro, {day}',
    emailIntro:
      'Voici le résumé du jour de votre assistant d’entreprise. Il suggère seulement ; vous décidez.',
    emailActions: 'Actions suggérées :',
    emailButton: 'Ouvrir l’Assistant d’entreprise',
  },
  seo: {
    nav: 'Recherche (SEO)',
    title: 'Recherche (SEO)',
    intro:
      'Comment teacherhubpro.com se porte dans les recherches Google et Bing sur les 28 derniers jours aux chiffres consolidés (les moteurs mettent environ 3 jours à les consolider), à côté des 28 jours précédents. Les chiffres sont relevés chaque matin après 6 h (heure de Porto Rico).',
    refresh: 'Actualiser maintenant',
    refreshStarted: 'Demandé. Les nouveaux chiffres apparaissent ici d’ici une ou deux minutes.',
    refreshRunning: 'Relevé des chiffres…',
    sample: 'Exemple',
    sampleNote: 'Chiffres inventés pour les tests : ce moteur de recherche n’est pas connecté ici.',
    notConnected: 'Non connecté',
    error_not_connected:
      'Ajoutez la clé de ce moteur de recherche dans Render pour voir ses chiffres.',
    error_unauthorized: 'Le moteur de recherche a refusé la clé. Vérifiez la clé dans Render.',
    error_not_found: 'Le site n’est pas dans ce compte, ou la clé n’y a pas accès.',
    error_unavailable:
      'Le moteur de recherche n’a pas répondu. Les chiffres sont relevés à nouveau demain, ou cliquez sur Actualiser maintenant.',
    never:
      'Pas encore de chiffres. Ils sont relevés après 6 h, ou cliquez sur Actualiser maintenant.',
    period: 'Du {from} au {to}',
    collected: 'Relevés {time}',
    metric: 'Chiffre',
    last28: '28 derniers jours',
    previous28: 'Les 28 jours précédents',
    change: 'Évolution',
    clicks: 'Clics',
    impressions: 'Affichages',
    clickRate: 'Taux de clics',
    position: 'Position moyenne',
    queries: 'Recherches principales',
    pages: 'Pages principales',
    search: 'Recherche',
    page: 'Page',
    almost: 'Presque en page 1',
    almostHint:
      'Recherches aux positions 8 à 20 : un titre plus clair, une meilleure description ou quelques mots utiles de plus sur la page peuvent les faire passer en page 1 ou y monter.',
    nothing: 'Rien pour l’instant.',
    noPositions: 'Bing ne donne pas encore de positions ici.',
  },
};
