// Progress reports: sending them, the signatures, the family portal section and the reminder.

export const progressFr = {
  progress: {
    heading: 'Bulletins de progrès pour les familles',
    intro:
      "Envoyez à chaque famille une copie du bulletin de son enfant tel qu'il est maintenant : les notes confirmées par l'enseignant, les présences et votre commentaire. Les familles le lisent dans leur portail et signent qu'elles l'ont lu.",
    title: 'Titre',
    titleHint: 'Par exemple : Progrès du premier trimestre',
    send: 'Envoyer aux familles',
    sent: 'Envoyé à {count} familles. Elles le voient dans leur portail famille.',
    none: "Aucun bulletin de progrès envoyé pour l'instant.",
    sentOn: 'Envoyé le {date}',
    counts: 'Signés : {signed} · En attente : {waiting}',
    open: 'Voir les signatures',
    openLabel: 'Voir les signatures pour « {title} »',
    back: 'Retour aux bulletins',
    col_report: 'Bulletin',
    col_signed: 'Signé',
    status_signed: 'Signé',
    status_waiting: 'En attente',
    remind: "Relancer les familles qui n'ont pas signé",
    remindHint:
      'Chaque famille ayant une adresse e-mail reçoit un nouveau lien vers son portail. Son ancien lien ne fonctionne plus.',
    reminded: 'Relances envoyées : {sent}. Familles sans e-mail : {noEmail}.',
    download: "Télécharger l'historique (CSV)",
    file: 'bulletins-de-progres',
    portalHeading: 'Bulletins de progrès',
    portalIntro:
      "Lisez chaque bulletin, puis tapez votre nom complet pour signer que vous l'avez lu.",
    col_category: 'Catégorie',
    col_weight: 'Poids',
    col_grade: 'Note',
    overall: 'Moyenne générale : {percent} ({letter})',
    noGrades: 'Pas encore de notes confirmées.',
    attendance:
      'Présences sur {days} jours de classe : {present} présent, {absent} absent, {tardy} en retard, {excused} excusé.',
    comment: "Commentaire de l'enseignant",
    signedName: 'Votre nom complet',
    sign: "Je l'ai lu",
    signLabel: 'Signer « {title} »',
    signedNote: 'Signé par {name} le {date}.',
    saved: 'Merci. Votre signature a été enregistrée.',
    emailSubject: 'Merci de lire et signer : {title}',
    emailBody:
      '{school} vous a envoyé le bulletin de progrès de {name}, « {title} ». Merci de le lire dans votre portail famille et de signer que vous l’avez lu.',
    emailButton: 'Lire et signer',
  },
};
