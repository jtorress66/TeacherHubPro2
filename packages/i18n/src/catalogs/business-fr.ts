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
    suggested: {
      title: 'Améliorations suggérées',
      intro:
        'Une fois par semaine, après l’audit du site, l’assistant rédige de meilleurs titres et descriptions de recherche pour les articles du blog et les ressources gratuites qui en ont besoin. Rien ne change sur le site tant que vous n’appuyez pas sur Utiliser, et l’adresse d’un article ne change jamais. Chaque passage coûte environ 2 centimes du budget IA de l’assistant.',
      suggest: 'Suggérer des améliorations',
      started: 'Demandé. Les propositions apparaissent ici dans quelques minutes.',
      drafting: 'L’assistant rédige. Cette page se met à jour toute seule.',
      overBudget:
        'Le budget IA de ce mois est épuisé. Les propositions reprennent le mois prochain.',
      none: 'Aucune proposition en attente. Les prochaines arrivent après l’audit hebdomadaire, ou appuyez sur Suggérer des améliorations.',
      now: 'Actuel',
      suggested: 'Suggéré',
      titleLabel: 'Titre',
      descriptionLabel: 'Description',
      characters: '{count} caractères',
      why: 'Pourquoi : {why}',
      use: 'Utiliser',
      dismiss: 'Écarter',
      reason_title_short: 'Titre trop court',
      reason_title_long: 'Titre trop long',
      reason_description_missing: 'Pas de description',
      reason_description_short: 'Description trop courte',
      reason_description_long: 'Description trop longue',
      reason_low_clicks: 'Souvent vu dans Google, rarement cliqué',
    },
    audit: {
      title: 'Audit du site',
      intro:
        'Une fois par semaine, l’assistant lit chaque page du plan du site, comme le font les moteurs de recherche, et liste ce qu’il faut corriger. Il vérifie aussi la vitesse de chargement des pages principales sur un téléphone.',
      run: 'Lancer l’audit',
      started: 'Demandé. L’audit commence dans la minute et prend quelques minutes.',
      running: 'L’audit est en cours. Cette page se met à jour toute seule.',
      never:
        'Pas encore d’audit. Le premier a lieu après 5 h (heure de Porto Rico), ou cliquez sur Lancer l’audit.',
      sampleNote:
        'Pages et vitesses inventées pour les tests : cette copie de l’application ne lit pas le vrai site.',
      checked: 'Audit du {time} · Pages vérifiées : {count}',
      sitemapFailed:
        'Le plan du site n’a pas pu être lu, donc aucune page n’a été vérifiée. Le prochain audit réessaiera, ou cliquez sur Lancer l’audit.',
      problems: 'Problèmes trouvés',
      none: 'Aucun problème trouvé sur les pages.',
      pageCount: 'Pages : {count}',
      more: 'Et {count} de plus.',
      speedTitle: 'Vitesse sur un téléphone',
      speedHint:
        'Selon PageSpeed Insights de Google. Un score de 90 ou plus est bon ; le contenu principal devrait s’afficher en 2,5 secondes au plus, et le décalage de mise en page rester sous 0,1.',
      performance: 'Score de vitesse',
      seoScore: 'Score SEO',
      lcp: 'Affichage du contenu principal',
      cls: 'Décalage de mise en page',
      seconds: '{seconds} s',
      notChecked: 'Non vérifié',
      speedError_not_connected:
        'Non connecté : ajoutez une clé PageSpeed Insights (PAGESPEED_API_KEY) au worker dans Render pour vérifier la vitesse.',
      speedError_unauthorized:
        'Google a refusé la clé PageSpeed. Vérifiez que l’API PageSpeed Insights est activée pour elle.',
      speedError_not_found: 'Google n’a pas pu vérifier ces pages.',
      speedError_unavailable: 'PageSpeed Insights n’a pas répondu. Le prochain audit réessaiera.',
    },
    issues: {
      unreachable: 'Ne s’est pas chargée',
      error_status: 'Page d’erreur (comme 404)',
      noindex: 'Masquée aux moteurs de recherche',
      redirected: 'L’adresse du plan du site redirige',
      canonical_elsewhere: 'Renvoie les moteurs de recherche vers une autre adresse',
      missing_title: 'Pas de titre',
      missing_description: 'Pas de description',
      duplicate_title: 'Même titre qu’une autre page',
      duplicate_description: 'Même description qu’une autre page',
      short_title: 'Titre trop court',
      long_title: 'Titre trop long',
      short_description: 'Description trop courte',
      long_description: 'Description trop longue',
      no_h1: 'Pas de titre principal',
      many_h1: 'Plusieurs titres principaux',
      missing_lang: 'Langue non indiquée',
      thin_content: 'Peu de texte',
      images_without_alt: 'Images sans description',
    },
    fixes: {
      unreachable:
        'L’adresse n’a pas répondu. Ouvrez-la pour vérifier ; il s’agissait peut-être d’une courte panne.',
      error_status:
        'Le plan du site contient une adresse qui répond par une erreur. Rétablissez la page ou retirez-la du plan du site.',
      noindex:
        'La page demande aux moteurs de recherche de ne pas l’afficher. C’est normal pour une page privée, mais pas pour une page publique.',
      redirected:
        'Le plan du site devrait contenir l’adresse finale, pas une adresse qui envoie ailleurs.',
      canonical_elsewhere:
        'Sa balise canonique désigne une autre page, que les moteurs de recherche affichent à sa place.',
      missing_title:
        'Les résultats de recherche affichent le titre comme lien bleu. Chaque page en a besoin.',
      missing_description:
        'Les moteurs de recherche affichent la description sous le lien. Écrivez-en une de 70 à 160 caractères.',
      duplicate_title:
        'Chaque page a besoin de son propre titre, pour que les moteurs sachent laquelle afficher.',
      duplicate_description:
        'Donnez à chaque page sa propre description qui dit ce qu’elle contient.',
      short_title:
        'Utilisez de 30 à 60 caractères (environ la moitié en chinois), avec les mots que les gens recherchent.',
      long_title:
        'Les résultats de recherche coupent les titres après environ 60 caractères. Placez les mots importants en premier.',
      short_description:
        'Utilisez de 70 à 160 caractères (environ la moitié en chinois) qui disent ce que la page propose.',
      long_description:
        'Les résultats de recherche coupent les descriptions après environ 160 caractères.',
      no_h1: 'Chaque page devrait avoir un titre principal (H1) qui dit de quoi elle parle.',
      many_h1: 'Gardez un seul titre principal (H1) et transformez les autres en sous-titres.',
      missing_lang:
        'La page n’indique pas sa langue, ce qui aide les moteurs de recherche à la montrer aux bonnes personnes.',
      thin_content:
        'Moins de 200 mots. Les pages qui expliquent davantage sont souvent mieux classées ; ajoutez du texte là où il aide les lecteurs.',
      images_without_alt:
        'Les images ont besoin d’une courte description (texte alternatif) pour les lecteurs d’écran et la recherche d’images.',
    },
  },
  inbox: {
    nav: 'Boîte de réception',
    title: 'Boîte de réception',
    intro:
      'Les courriels de vos prospects et clients, chacun avec une réponse rédigée pour vous par l’assistant. Lisez-la, modifiez ce que vous voulez et envoyez-la, ou écartez le courriel. Les courriels de toute autre personne restent uniquement dans votre boîte aux lettres.',
    studentRule:
      'Les courriels qui pourraient concerner un élève en particulier, ou qui portent sur la confidentialité, les données personnelles, un remboursement ou une résiliation, sont signalés et ne sont jamais montrés à l’IA : répondez-y vous-même.',
    notConnected:
      'La boîte de réception n’est pas encore connectée. Dès que votre boîte aux lettres transfère une copie de vos courriels à Resend et que le webhook Resend est configuré, les nouveaux courriels apparaissent ici.',
    empty: 'Aucun courriel en attente de réponse.',
    from: 'De {name} <{email}>',
    sender_lead: 'Prospect',
    sender_customer: 'Client',
    received: 'Reçu le {date}',
    theirEmail: 'Son courriel',
    flagged: 'Pourrait concerner un élève : l’IA ne l’a donc pas lu. Rédigez vous-même la réponse.',
    flagged_privacy:
      'Porte sur la confidentialité ou les données personnelles : l’IA ne l’a donc pas lu. Rédigez vous-même la réponse.',
    flagged_refund:
      'Porte sur un remboursement ou une résiliation : l’IA ne l’a donc pas lu. Rédigez vous-même la réponse.',
    waiting:
      'Pas de brouillon : l’assistant était indisponible ou le budget IA du mois est épuisé. Rédigez votre réponse ci-dessous.',
    drafted: 'Rédigé par l’assistant. Vérifiez-le avant de l’envoyer.',
    language: 'Langue de la signature',
    subject: 'Objet',
    reply: 'Votre réponse',
    replyHint:
      'Votre signature est ajoutée sous la réponse. Les réponses arrivent dans votre boîte aux lettres.',
    send: 'Envoyer la réponse',
    dismiss: 'Écarter',
    sent: 'Réponse envoyée.',
    failed: 'La réponse n’a pas pu être envoyée. Réessayez dans une minute.',
    emptyBody: 'Écrivez une réponse avant d’envoyer.',
    closedTitle: 'Traités récemment',
    status_replied: 'Répondu le {date}',
    status_dismissed: 'Écarté le {date}',
  },
  social: {
    nav: 'Marketing',
    title: 'Marketing',
    intro:
      'Chaque lundi dès 8 h (heure de Porto Rico), l’assistant rédige une publication LinkedIn et une publication pour la communauté YouTube sur les articles de blog de la semaine, en anglais et en espagnol. Il ne dit que ce que disent les articles. Environ 3 cents par semaine.',
    howTo:
      'LinkedIn et YouTube ne permettent pas aux petites entreprises de publier automatiquement : copiez une publication, collez-la sur le réseau, puis marquez-la comme publiée.',
    draftNow: 'Rédiger maintenant',
    started: 'Demandé. Les brouillons apparaîtront ici d’ici quelques minutes.',
    overBudget: 'Le budget IA du mois est épuisé. Les brouillons reprennent le mois prochain.',
    drafting: 'L’assistant rédige les publications de la semaine…',
    empty:
      'Pas encore de brouillons. Les premiers sont rédigés le lundi après 8 h, ou cliquez sur Rédiger maintenant.',
    week: 'Semaine du {date}',
    copy: 'Copier le texte et le lien',
    copied: 'Copié',
    markPosted: 'Marquer comme publiée',
    dismiss: 'Écarter',
    status_pending: 'En attente',
    status_posted: 'Publiée',
    status_dismissed: 'Écartée',
  },
  outreach: {
    waitingCount:
      '{count} prospects d’écoles, de districts ou d’entreprises attendent une réponse depuis 3 jours ou plus.',
    waiting: 'Vous attend',
    draft: 'Rédiger une lettre de prise de contact',
    drafting: 'L’assistant rédige la lettre…',
    drafted:
      'Rédigée par l’assistant à partir du prénom, de l’organisation, du rôle et de la demande. Vérifiez-la avant de l’envoyer.',
    failed: 'L’assistant n’a pas pu rédiger cette lettre. Écrivez-la ci-dessous.',
    letterFor: 'Lettre pour {name}',
    subject: 'Objet',
    language: 'Langue de la signature',
    letter: 'Votre lettre',
    hint: 'Votre signature est ajoutée sous la lettre. L’envoi marque le prospect comme contacté.',
    send: 'Envoyer la lettre',
    dismiss: 'Écarter',
    sentOn: 'Lettre envoyée le {date}',
    notice_sent: 'Lettre envoyée.',
    notice_failed: 'La lettre n’a pas pu être envoyée. Réessayez dans une minute.',
    notice_emptyBody: 'Écrivez un objet et une lettre avant d’envoyer.',
    notice_overBudget:
      'Le budget IA du mois est épuisé. Écrivez la lettre vous-même ou réessayez le mois prochain.',
  },
  health: {
    emailSubject: 'Chiffres hebdomadaires de TeacherHubPro : semaine du {week}',
    emailIntro:
      'Voici les chiffres de la semaine dernière, issus de Stripe, Anthropic, Bunny et de vos coûts fixes.',
    emailNotKnown: 'inconnu',
    emailWeekBefore: 'La semaine d’avant, le solde était de {amount}.',
    emailSignups: 'Inscriptions de la semaine dernière',
    emailNotes: 'Notes de l’assistant d’entreprise',
    emailButton: 'Ouvrir Santé de l’entreprise',
    nav: 'Santé de l’entreprise',
    title: 'Santé de l’entreprise',
    intro:
      'Ce que les clients ont payé, ce qu’a coûté le fonctionnement de TeacherHubPro et ce qui reste, semaine par semaine. Les chiffres sont lus chaque matin à 6 h, heure de Porto Rico.',
    refresh: 'Actualiser',
    refreshStarted: 'Lecture des chiffres en cours. Rechargez la page dans une minute.',
    lastRefreshed: 'Dernière lecture : {when}',
    neverRefreshed:
      'Pas encore lus. Les premiers chiffres arrivent à 6 h, heure de Porto Rico, ou cliquez sur Actualiser.',
    weeksTitle: 'Semaine par semaine',
    colWeek: 'Semaine du',
    thisWeek: 'Cette semaine jusqu’ici',
    paid: 'Payé par les clients',
    fees: 'Frais Stripe',
    refunds: 'Remboursements',
    kept: 'Il vous reste',
    claude: 'Claude (IA)',
    bunny: 'Bunny (vidéos)',
    fixed: 'Coûts fixes',
    profit: 'Solde',
    profitIncomplete:
      '* Tous les coûts ne sont pas encore connectés : ce n’est donc pas le tableau complet.',
    noWeeks: 'Pas encore de semaine.',
    sourcesTitle: 'Connexions',
    source_income: 'Stripe : ce que les clients ont payé',
    source_claude: 'Anthropic : la facture de Claude',
    source_bunny: 'Bunny : la facture des vidéos',
    status_live: 'Connecté',
    status_sample: 'Exemple',
    status_not_connected: 'Non connecté',
    status_unavailable: 'N’a pas répondu',
    status_starting: 'Commence à compter demain',
    sampleNote:
      'Les chiffres d’exemple sont inventés, pour les tests. Les vrais chiffres apparaissent une fois la clé ajoutée sur Render.',
    recurringTitle: 'Revenu mensuel récurrent',
    recurring: '{amount} par mois grâce à {count} abonnements payants',
    recurringHint:
      'Ce que rapportent les forfaits actifs chaque mois ; un forfait annuel compte pour un douzième.',
    channelsTitle: 'D’où viennent les inscriptions',
    colChannel: 'Comment on nous a trouvés',
    colThisWeek: 'Cette semaine',
    colFourWeeks: '4 dernières semaines',
    colCustomers: 'Payants aujourd’hui',
    channelUnknown: 'Inconnu',
    noSignups: 'Pas encore d’inscription.',
    fixedTitle: 'Coûts fixes mensuels',
    fixedHint:
      'Les factures qui ne peuvent pas être lues automatiquement, comme Render, Hostinger ou le domaine. Chaque semaine compte pour 12/52 du mois.',
    fixedName: 'Nom',
    fixedAmount: 'Montant mensuel (US$)',
    fixedAdd: 'Ajouter le coût',
    fixedRemove: 'Retirer {name}',
    fixedWeekly: '{amount} par semaine au total',
    fixedNone: 'Pas encore de coût fixe.',
  },
};
