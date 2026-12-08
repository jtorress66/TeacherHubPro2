// Consentement des familles : les pages du personnel, la liste des réponses et le registre, la
// section du portail famille, le courriel de rappel et le téléchargement des données de l’école.

export const consentFr = {
  consent: {
    navLink: 'Consentement des familles',
    pageTitle: 'Consentement des familles',
    intro:
      'Demandez aux familles un oui ou un non : une sortie scolaire, des photos, l’utilisation des informations des élèves ou d’outils d’IA, ou toute autre chose. Les familles répondent dans leur portail famille et signent en tapant leur nom. Vous voyez qui a répondu, et chaque réponse est conservée.',
    newRequest: 'Demander aux familles',
    audience: 'Pour qui ?',
    wholeSchool: 'Toute l’école',
    kind: 'Type',
    kind_permission: 'Autorisation (une sortie, des photos, une activité)',
    kind_data_consent: 'Utilisation des informations de l’élève',
    kind_ai_use: 'Utilisation d’outils d’IA',
    kind_other: 'Autre',
    badge_permission: 'Autorisation',
    badge_data_consent: 'Informations de l’élève',
    badge_ai_use: 'Outils d’IA',
    badge_other: 'Autre',
    title: 'Titre',
    details: 'Ce qui est demandé aux familles',
    detailsHint:
      'Dites à quoi cela sert, quand cela a lieu et ce qui se passe si une famille dit non. Les familles le lisent tel que vous l’écrivez.',
    dueDate: 'Répondre avant le (facultatif)',
    post: 'Envoyer aux familles',
    posted: 'Envoyé. Les familles le voient dans leur portail famille.',
    noClasses: 'Ajoutez d’abord une classe. Vous pourrez ensuite interroger ses familles.',
    listHeading: 'Demandes',
    noRequests: 'Aucune demande pour l’instant.',
    forSchool: 'Toute l’école',
    counts: 'Acceptées : {approved} · Refusées : {declined} · En attente : {waiting}',
    dueOn: 'Répondre avant le {date}',
    open: 'Voir les réponses',
    openLabel: 'Voir les réponses à « {title} »',
    delete: 'Supprimer',
    deleteLabel: 'Supprimer « {title} » et ses réponses',
    deleted: 'Supprimé.',
    back: 'Retour au consentement des familles',
    answersTitle: 'Réponses : {title}',
    answersIntro:
      'Chaque élève concerné par cette demande, avec la réponse la plus récente de sa famille. Les familles qui n’ont pas répondu apparaissent en premier.',
    col_student: 'Élève',
    col_answer: 'Réponse',
    col_signedBy: 'Signé par',
    col_answered: 'Répondu le',
    col_reminder: 'Rappel',
    col_request: 'Demande',
    status_approved: 'Accepté',
    status_declined: 'Refusé',
    status_waiting: 'En attente',
    remindAll: 'Relancer les familles en attente',
    remindHint:
      'Chaque famille qui a une adresse courriel reçoit un courriel avec un nouveau lien vers son portail famille. Son ancien lien ne fonctionne plus.',
    remindOne: 'Relancer',
    remindOneLabel: 'Relancer la famille de {name}',
    reminded: 'Rappels envoyés : {sent}.',
    remindedNoEmail:
      'Rappels envoyés : {sent}. Familles sans adresse courriel : {noEmail}. Ajoutez-en une dans la liste de la classe, ou donnez-leur vous-même leur lien famille.',
    noEmail: 'Pas de courriel de la famille',
    download: 'Télécharger le registre (CSV)',
    historyHeading: 'Toutes les réponses',
    historyIntro:
      'Chaque réponse est conservée, pour que vous voyiez quand une famille a changé d’avis.',
    historyNone: 'Aucune réponse pour l’instant.',
    file: 'consentement-familles',
    portalHeading: 'Votre accord est demandé',
    portalIntro: 'Lisez chaque demande, puis répondez. Tapez votre nom complet pour signer.',
    portalNone: 'Rien à approuver pour le moment.',
    portalAnswer: 'Votre réponse : {status}. Signé par {name} le {date}.',
    portalChange: 'Vous pouvez changer votre réponse à tout moment.',
    signedName: 'Votre nom complet',
    approve: 'J’accepte',
    decline: 'Je n’accepte pas',
    portalSaved: 'Merci. Votre réponse a été enregistrée.',
    portalTooMany:
      'Beaucoup de réponses ont été envoyées depuis ce lien aujourd’hui. Veuillez réessayer demain.',
    emailSubject: 'Merci de répondre : {title}',
    emailHello: 'Bonjour,',
    emailBody:
      '{school} vous demande votre réponse au sujet de {name} : « {title} ». Ouvrez votre portail famille pour la lire et répondre.',
    emailButton: 'Ouvrir le portail famille',
    emailNewLink:
      'Ceci est un nouveau lien vers votre portail famille. Les anciens liens ne fonctionnent plus.',
    rulesHeading: 'Règles de l’école',
    rulesIntro:
      'Choisissez ce que les familles doivent accepter d’abord. Seules les personnes qui dirigent l’école peuvent les modifier. Les deux sont désactivées jusqu’à ce que quelqu’un les active.',
    rulesLinks: 'Les élèves ont d’abord besoin du consentement de la famille',
    rulesLinksHint:
      'Le lien de l’élève et les jeux en direct ne s’ouvrent qu’après l’accord de sa famille à une demande « Utilisation des informations de l’élève ».',
    rulesAi: 'Utilisation de l’IA sur le travail des élèves',
    rulesAi_off: 'Ne dépend pas des familles',
    rulesAi_opt_in: 'Seulement les élèves dont la famille a accepté l’IA',
    rulesAi_opt_out: 'Tous les élèves, sauf ceux dont la famille a refusé l’IA',
    rulesAiHint:
      'Concerne les suggestions de notes de l’IA, les parcours d’apprentissage et les analyses sur les élèves. Les familles répondent à une demande « Utilisation d’outils d’IA ». L’IA ne reçoit jamais le nom d’un élève.',
    rulesSave: 'Enregistrer les règles',
    rulesSaved: 'Règles enregistrées.',
    rulesLinksOn:
      'Les liens des élèves et les jeux en direct ne s’ouvrent qu’avec le consentement de la famille.',
    rulesLinksOff:
      'Les liens des élèves et les jeux en direct s’ouvrent sans consentement de la famille.',
    rulesAiNow: 'Utilisation de l’IA sur le travail des élèves : {rule}.',
    templateHeading: 'Texte prêt à l’emploi',
    templateHint:
      'Remplit le formulaire ci-dessous. Relisez-le et modifiez ce que vous voulez avant de l’envoyer.',
    template_data_consent: 'Utilisation des informations de l’élève',
    template_ai_use: 'Utilisation d’outils d’IA',
    template_data_consent_title: 'Utilisation des informations de l’élève dans TeacherHubPro',
    template_data_consent_details:
      'Notre école utilise TeacherHubPro pour le travail en classe, les notes, l’assiduité et les messages aux familles. Il conserve le nom, la classe, les notes, l’assiduité et les travaux de votre enfant pour que les enseignants puissent enseigner et rendre compte des progrès. Votre enfant ouvre ses travaux avec un lien privé, sans compte ni mot de passe. L’école peut télécharger ou supprimer ces informations à tout moment. Si vous n’êtes pas d’accord, parlez à l’enseignant(e) des autres façons pour votre enfant de faire le travail en classe.',
    template_ai_use_title: 'Utilisation d’outils d’IA pour le travail scolaire',
    template_ai_use_details:
      'Les enseignants peuvent utiliser des outils d’IA dans TeacherHubPro pour suggérer des notes et des commentaires sur les réponses écrites, préparer des exercices au niveau de votre enfant et résumer ses progrès. L’IA ne reçoit jamais le nom de votre enfant. L’enseignant(e) vérifie chaque suggestion, et rien ne compte avant sa confirmation. Si vous n’êtes pas d’accord, l’enseignant(e) fait ce travail pour votre enfant sans IA.',
    linkWaiting: 'S’ouvre après le consentement de la famille',
    studentBlocked:
      'Ta famille doit donner son accord avant que cette page s’ouvre. Demande à ton enseignant(e).',
    noAiPermission: 'Pas d’accord pour l’IA : notez à la main',
    changeAnswer: 'Modifier ma réponse',
  },
};
