import type { MarketingMessages } from './marketing-types.ts';

// Le texte du site public en français : pages marketing, chat du site et pages légales.
// Tout ce qu'il dit doit être vrai de l'application aujourd'hui.

export const marketingFr: MarketingMessages = {
  marketing: {
    marketplace: {
      badgeAlt: 'Télécharger depuis Google Workspace Marketplace',
      trademark:
        'Google Workspace Marketplace et le logo Google Workspace Marketplace sont des marques de Google LLC.',
    },
    nav: {
      label: 'Principal',
      demo: 'Démo',
      features: 'Fonctions',
      useCases: 'Pour qui',
      pricing: 'Tarifs',
      freeTools: 'Outils gratuits',
      contact: 'Contact',
      logIn: 'Se connecter',
      startTrial: 'Essai gratuit',
    },
    footer: {
      tagline:
        'Le système d’exploitation éducatif intelligent pour les enseignants, les écoles et les familles qui font l’école à la maison.',
      product: 'Produit',
      useCases: "Cas d'usage",
      company: 'Entreprise',
      legal: 'Mentions légales et confiance',
      ai: "Fonctionnalités d'IA",
      integrations: 'Intégrations',
      enterprise: 'Écoles et districts',
      help: 'Aide',
      rights: '© {year} TeacherHubPro',
      follow: 'Suivre TeacherHubPro',
      linkedin: 'TeacherHubPro sur LinkedIn',
      youtube: 'TeacherHubPro sur YouTube',
    },
    testimonials: {
      nancy:
        'TeacherHubPro m’a permis de simplifier la planification des cours, d’organiser les activités de classe et de réduire le temps que je consacre aux tâches administratives. Avoir ces outils sur une seule plateforme me permet de consacrer plus de temps à l’enseignement et aux besoins d’apprentissage individuels de mes élèves.',
      omayra:
        'TeacherHubPro offre des outils pratiques qui rendent la gestion de classe et la planification pédagogique plus efficaces. Ses fonctions assistées par l’IA m’aident à préparer du matériel pédagogique, à favoriser l’engagement des élèves et à gérer plus efficacement mes responsabilités quotidiennes d’enseignement.',
      johana:
        'J’ai ouvert l’application et exploré la partie génération par IA : j’ai créé une classe, choisi des normes, créé un devoir et un jeu, entre autres. J’ai trouvé l’application facile à utiliser. Elle a généré rapidement les devoirs et m’a permis de les enregistrer en PDF. J’ai remarqué qu’elle produit des notes, des rapports de résultats et des présentations. Je pense que c’est une bonne application à proposer aux écoles, car elle est de son temps, avec des outils d’IA.',
    },
    landing: {
      translatedFromSpanish: 'Traduit de l’espagnol',
      pilotCta: 'Demander un projet pilote pour votre école',
      pillarPlanTitle: 'Planifier et créer',
      pillarPlanText:
        'Transformez une phrase en une semaine de plans, de diapositives et de fiches, alignés sur les normes de votre choix.',
      pillarTeachTitle: 'Enseigner et captiver',
      pillarTeachText:
        'Présentez en direct pendant que les élèves répondent sur leur propre appareil, utilisez 11 types de jeux éducatifs et faites l’appel en quelques gestes.',
      pillarGradeTitle: 'Évaluer et communiquer',
      pillarGradeText:
        'Importez un test PDF, confirmez les notes suggérées par l’IA, imprimez les bulletins et partagez les notes confirmées avec les familles.',
      testimonialsTitle: 'Ce qu’en disent les enseignants',
      translatedNote: 'Traduit de l’anglais',
      teacherRole: 'Enseignant·e',
      metaTitle: 'TeacherHubPro : système d’exploitation éducatif intelligent',
      metaDescription:
        'Planifiez, notez, soutenez chaque élève et associez les familles dans un système d’exploitation éducatif intelligent. L’IA propose, vous décidez.',
      featuresTitle: 'Tout ce dont une semaine de cours a besoin',
      featuresIntro:
        'Un seul système connecté pour planifier, enseigner, noter et communiquer avec les familles.',
      howTitle: 'Comment ça marche',
      how1Title: 'Créez vos classes',
      how1Text:
        "Ajoutez une classe et importez votre liste d'élèves depuis un tableur ou depuis Google Classroom.",
      how2Title: "Laissez l'IA rédiger un brouillon",
      how2Text:
        "Demandez un plan hebdomadaire, des diapositives, une fiche d'exercices, un quiz ou toute une semaine de préparation. Chaque résultat est un brouillon.",
      how3Title: 'Relisez et utilisez',
      how3Text:
        "Modifiez ce que vous voulez, puis enseignez, attribuez, notez et partagez. Rien n'arrive aux élèves ni aux familles avant que vous ne l'approuviez.",
      sourcesTitle: 'Une IA digne de confiance, appuyée par des sources',
      sources1Title: 'Appuyée par des sources fiables',
      sources1Text:
        'En un clic, une fiche reçoit des liens vers des sites web fiables et adaptés aux enfants, comme la NASA, le Smithsonian, National Geographic et Khan Academy, qui appuient ses faits.',
      sources2Title: 'Signale ce qu’elle ne peut pas confirmer',
      sources2Text:
        'Toute affirmation que ces sites n’appuient pas est listée pour que vous la vérifiiez.',
      sources3Title: 'Vous avez le dernier mot',
      sources3Text: 'Rien n’arrive aux élèves avant que vous l’approuviez.',
      whoTitle: 'Conçu pour',
      whoIntro:
        "Les enseignants en classe, les familles qui font l'école à la maison, les tuteurs et des écoles entières.",
      trustTitle: "Des données d'élèves traitées avec soin",
      trustIntro: "Les élèves sont mineurs, et l'application est conçue en conséquence.",
      trust1:
        'Les élèves et les parents utilisent des liens privés, pas des comptes. Les liens sont aléatoires, stockés uniquement sous forme de hachages et peuvent être révoqués.',
      trust2:
        'Chaque donnée appartient à une seule école, et seuls les enseignants de cette école peuvent y accéder.',
      trust3:
        "L'IA ne reçoit que ce dont une tâche a besoin. Les analyses sur les élèves reçoivent des chiffres, jamais un nom.",
      trust4:
        "Les notes et suggestions de l'IA restent des brouillons jusqu'à ce qu'un enseignant les confirme.",
      trustMore: 'Visiter le centre de confiance',
      pricingTitle: 'Des tarifs simples',
      pricingIntro:
        'Commencez par un essai gratuit de {days} jours. Aucune carte de paiement requise.',
      pricingSee: 'Voir toutes les formules',
      faqTitle: 'Questions',
      faq1Q: "Ai-je besoin d'une carte de paiement pour l'essai ?",
      faq1A:
        "Non. L'essai vous donne un accès complet pendant 7 jours ; vous ne choisissez une formule que si vous souhaitez continuer.",
      faq2Q: "L'IA note-t-elle à ma place ?",
      faq2A:
        "Elle suggère des notes et des commentaires pour les réponses ouvertes. Vous confirmez chaque note avant qu'elle ne compte.",
      faq3Q: 'Quelles langues sont prises en charge ?',
      faq3A:
        "TeacherHubPro est entièrement disponible en sept langues : anglais, espagnol, français, portugais, allemand, italien et chinois, et l'IA écrit dans la langue de votre choix.",
      faq4Q: 'Fonctionne-t-elle avec Google Classroom ?',
      faq4A:
        "Oui. Vous pouvez importer des listes d'élèves, publier des devoirs et des documents Word, envoyer des présentations sous forme de Google Slides et créer des quiz Google Forms.",
      faq5Q: "Toute mon école peut-elle l'utiliser ?",
      faq5A:
        "Oui. Les formules École et District ajoutent des enseignants à une même école, avec des pages d'administration et l'import en masse.",
      faq6Q: 'Puis-je faire confiance à ce que l’IA écrit ?',
      faq6A:
        'Vous pouvez le vérifier. En un clic, une fiche est appuyée par des liens vers des sites web fiables et adaptés aux enfants qui confirment ses faits, et ce qu’ils ne confirment pas est signalé. Rien n’arrive aux élèves avant que vous l’approuviez.',
      ctaTitle: 'Essayez-la avec vos propres classes',
      ctaText:
        "Créez une classe en quelques minutes et laissez l'IA préparer un brouillon de votre semaine prochaine.",
    },
    freeTools: {
      faq1Q: 'Ces outils sont-ils vraiment gratuits ?',
      faq1A:
        'Oui. Utilisez le calculateur de notes, le générateur de groupes aléatoires et le créateur de grilles d’évaluation autant que vous voulez, sans compte et sans essai.',
      faq2Q: 'Enregistrez-vous ce que je saisis ?',
      faq2A:
        'Non. Chaque outil fonctionne dans votre navigateur : les noms, les notes et le texte des grilles ne nous parviennent jamais. Quand vous fermez la page, tout disparaît ; imprimez ou copiez ce que vous voulez garder.',
      faq3Q: 'Puis-je les utiliser avec ma classe ?',
      faq3A:
        'Oui. Tirez des noms ou formez des groupes au tableau, imprimez une grille à distribuer ou calculez une moyenne pondérée pendant une réunion avec les parents.',
      faq4Q: 'Qu’apporte TeacherHubPro en plus ?',
      faq4A:
        'L’espace de travail complet réunit vos classes, votre carnet de notes, les présences et les bulletins, et son IA rédige des plans de cours, des fiches d’exercices et des quiz que vous relisez. Commencez un essai gratuit pour le découvrir.',
      metaTitle: 'Outils gratuits : notes, groupes et grilles',
      metaDescription:
        'Outils gratuits pour enseignants, sans inscription : moyenne pondérée, groupes aléatoires, tirage de noms et grilles d’évaluation à imprimer.',
      title: 'Outils gratuits pour enseignants',
      intro: 'Utilisez-les tout de suite, sans compte.',
      open: 'Ouvrir',
      privacy:
        'Tout reste sur votre ordinateur : rien de ce que vous saisissez ici ne nous est envoyé ni enregistré.',
      more: 'Plus d’outils gratuits',
      gradeName: 'Calculateur de notes',
      gradeMetaTitle: 'Calculateur de moyenne pondérée pour enseignants : gratuit',
      gradeMetaDescription:
        'Calculateur gratuit de moyenne pondérée : saisissez poids et notes pour voir le pourcentage final, la lettre et le GPA. Rien ne quitte votre ordinateur.',
      gradeSummary:
        'Des catégories pondérées en entrée ; le pourcentage final, la lettre et le GPA en sortie.',
      gradeIntro:
        'Ajoutez chaque catégorie avec son poids et saisissez les notes. La note finale se met à jour pendant la saisie.',
      category: 'Catégorie {n}',
      name: 'Nom',
      weight: 'Poids (%)',
      scores: 'Notes',
      scoresHint: 'Une par ligne, comme 18/20, 85 ou 92%.',
      unread: '{count} n’ont pas pu être lues et sont ignorées.',
      addCategory: 'Ajouter une catégorie',
      removeCategory: 'Supprimer la catégorie',
      result: 'Note finale',
      average: 'Moyenne : {percent}%',
      noScores: 'Pas encore de notes',
      letter: 'Lettre',
      gpa: 'GPA (échelle de 4,0)',
      empty: 'Saisissez des notes pour voir le résultat.',
      weightWarning:
        'Les poids font {total}%, et non 100%, donc chaque catégorie compte en proportion de son poids.',
      gradeCta:
        'Le carnet de notes de TeacherHubPro fait ce calcul pour chaque élève au fil de la saisie, et remplit les bulletins.',
      groupName: 'Générateur de groupes aléatoires',
      groupMetaTitle: 'Générateur de groupes aléatoires et tirage au sort de noms',
      groupMetaDescription:
        'Collez votre liste de classe pour former des groupes au hasard ou tirer un élève au sort. Gratuit, sans inscription, et les noms restent chez vous.',
      groupSummary:
        'Collez une liste de classe, puis formez des groupes au hasard ou tirez un nom.',
      groupIntro:
        'Collez les noms, choisissez comment les répartir et appuyez sur le bouton. Appuyez de nouveau pour d’autres groupes.',
      names: 'Noms',
      namesHint: 'Un par ligne, ou séparés par des virgules.',
      namesCount: '{count} noms',
      splitBy: 'Répartir par',
      byCount: 'Nombre de groupes',
      bySize: 'Personnes par groupe',
      howMany: 'Combien',
      make: 'Former les groupes',
      group: 'Groupe {n}',
      pick: 'Tirer un nom',
      picked: 'Tiré au sort : {name}',
      groupCta:
        'Dans TeacherHubPro, vos listes de classe sont déjà là pour les présences, les notes et les jeux en direct.',
      rubricName: 'Créateur de grilles d’évaluation',
      rubricMetaTitle: 'Créateur de grille d’évaluation gratuit pour enseignants',
      rubricMetaDescription:
        'Créez une grille d’évaluation avec vos propres critères et niveaux, puis imprimez-la ou copiez-la dans un document. Gratuit, sans inscription.',
      rubricSummary: 'Des critères et des niveaux dans une grille à imprimer ou copier.',
      rubricIntro:
        'Nommez vos critères et vos niveaux, décrivez chaque case, puis imprimez ou copiez la grille.',
      rubricTitle: 'Titre de la grille',
      rubricTitleDefault: 'Ma grille',
      print: 'Imprimer',
      copy: 'Copier en texte',
      copied: 'Copié.',
      rubricCta:
        'TeacherHubPro rédige des grilles avec l’IA, les enregistre et s’en sert pour corriger les rédactions.',
      faqTitle: 'Questions fréquentes',
      relatedTitle: 'Autres outils gratuits pour enseignants',
      gradeFaq1Q: 'Comment calcule-t-on une moyenne pondérée ?',
      gradeFaq1A:
        'La moyenne de chaque catégorie correspond aux points obtenus divisés par les points possibles. Chaque moyenne est multipliée par son poids, puis le total est divisé par la somme des poids. Une catégorie encore sans notes est ignorée, et les autres comptent en proportion de leur poids.',
      gradeFaq2Q: 'Quelles lettres et quel GPA utilise-t-il ?',
      gradeFaq2A:
        'A correspond à 90 % et plus, B à 80 %, C à 70 % et D à 60 % ; en dessous de 60 %, c’est F. Le GPA est sur une échelle de 4,0 : 90 % ou plus donne 4,0 et, dans chaque tranche, chaque point compte pour un dixième, donc 85 % donne 3,5.',
      gradeFaq3Q: 'Les poids doivent-ils totaliser 100 % ?',
      gradeFaq3A:
        'Non. S’ils font plus ou moins, chaque catégorie compte quand même en proportion de son poids, et le calculateur vous indique le total.',
      groupFaq1Q: 'Combien de noms puis-je utiliser ?',
      groupFaq1A: 'Jusqu’à 200, un par ligne ou séparés par des virgules.',
      groupFaq2Q: 'Puis-je former des groupes d’une taille fixe ?',
      groupFaq2A:
        'Oui. Choisissez « Personnes par groupe » pour des groupes d’une certaine taille, ou « Nombre de groupes » pour répartir la classe en autant de groupes. Appuyez de nouveau sur le bouton pour un nouveau mélange.',
      groupFaq3Q: 'Les noms sont-ils enregistrés quelque part ?',
      groupFaq3A:
        'Non. Les groupes sont formés dans votre navigateur ; rien de ce que vous collez ne nous est envoyé ni enregistré.',
      rubricFaq1Q: 'Qu’est-ce qu’une grille d’évaluation ?',
      rubricFaq1A:
        'Un guide de notation : un tableau avec les critères évalués sur le côté, les niveaux de réussite en haut et une description de chaque niveau pour chaque critère.',
      rubricFaq2Q: 'Comment créer une grille ici ?',
      rubricFaq2A:
        'Donnez-lui un titre, nommez vos critères et vos niveaux, puis décrivez chaque case. Appuyez ensuite sur Imprimer, ou sur Copier en texte pour la coller dans un document.',
      rubricFaq3Q: 'L’IA peut-elle rédiger la grille pour moi ?',
      rubricFaq3A:
        'Dans TeacherHubPro, oui : l’IA rédige un brouillon de grille et vous le modifiez avant de l’utiliser. Cet outil gratuit en est la version manuelle, sans compte.',
    },
    home: {
      bestValue: 'Meilleur rapport qualité-prix',
      seeItWork: 'Voir en action',
      fullTour: 'Suivez la visite complète, étape par étape',
      factTrial: 'Essai gratuit de {days} jours',
      factNoCard: 'Aucune carte de paiement',
      factLanguages: '7 langues',
      factSources: 'IA appuyée par des sources fiables',
      demoEyebrow: 'Voir en action',
      demoTitle: 'Une phrase. Une semaine entière.',
      demoIntro:
        'Choisissez une tâche et regardez TeacherHubPro la faire. L’IA rédige des brouillons, et rien n’arrive aux élèves ni aux familles sans votre accord.',
      demoLabel: 'Démonstration',
      sampleNote: 'Classe d’exemple, à titre d’illustration.',
      replay: 'Revoir',
      tabPrep: 'Préparer ma semaine',
      tabGrade: 'Corriger un test',
      tabGame: 'Lancer un jeu en direct',
      tabFamily: 'Informer les familles',
      prepTitle: 'Agent de préparation',
      prepText:
        'Tapez une phrase. Vous obtenez un plan du lundi au vendredi, des diapositives, des fiches, un quiz du vendredi et un e-mail aux parents, prêts à vérifier.',
      prepRule: 'Tout reste un brouillon jusqu’à votre approbation.',
      prepPrompt: 'Les fractions pour ma classe de CM1, semaine du 23 novembre',
      prepMon: 'Lun',
      prepTue: 'Mar',
      prepWed: 'Mer',
      prepThu: 'Jeu',
      prepFri: 'Ven',
      prepDay1: 'Qu’est-ce qu’une fraction ?',
      prepDay2: 'Les fractions sur une droite graduée',
      prepDay3: 'Fractions équivalentes',
      prepDay4: 'Comparer des fractions',
      prepDay5: 'Révision et quiz',
      prepSlides: '5 présentations',
      prepWorksheets: '5 fiches d’exercices',
      prepQuiz: 'Quiz du vendredi',
      prepEmail: 'E-mail aux parents',
      draft: 'Brouillon',
      approved: 'Approuvé',
      prepReview: 'Vérifiez chaque élément, modifiez ce que vous voulez, puis approuvez.',
      prepApprove: 'Approuver la semaine',
      prepDone:
        'Approuvé. Les diapositives et les fiches sont prêtes, et l’e-mail aux parents est envoyé.',
      gradeTitle: 'Correction par IA',
      gradeText:
        'Les élèves répondent depuis un lien privé. L’IA propose une note et explique pourquoi, et vous la gardez ou la modifiez en un clic.',
      gradeRule: 'Seules les notes que vous confirmez vont au carnet de notes et aux bulletins.',
      gradeQuestionLabel: 'Question 4 · Réponse courte',
      gradeQuestion: 'Pourquoi faut-il un dénominateur commun avant d’additionner 1/3 et 1/4 ?',
      gradeAnswerLabel: 'Réponse de l’élève',
      gradeAnswer:
        'Parce que les parts n’ont pas la même taille, on ne peut pas les additionner directement. On les transforme toutes les deux en douzièmes : 4/12 + 3/12 = 7/12.',
      gradeSuggestion: 'Suggestion de l’IA',
      gradeReason1: 'Explique pourquoi les parts doivent correspondre',
      gradeReason2: 'Dénominateur commun et somme corrects',
      gradeReason3: 'Pourrait nommer les « fractions équivalentes »',
      gradeKeep: 'Garder {score}',
      gradeChange: 'Passer à {score}',
      gradeKept: 'Confirmée par vous · dans le carnet de notes',
      gradeChanged: 'Passée à {score} par vous · dans le carnet de notes',
      gameTitle: 'Jeux en direct',
      gameText:
        'Lancez un jeu, affichez le code PIN, et la classe rejoint depuis un téléphone, une tablette ou un ordinateur. Les scores s’actualisent en direct.',
      gameRule: 'Les élèves rejoignent avec un code PIN et leur nom. Aucun compte.',
      gameJoin: 'Rejoignez sur teacherhubpro.com/play',
      gameTeam1: 'Équipe Hibou',
      gameTeam2: 'Équipe Renard',
      gameTeam3: 'Équipe Abeille',
      gameQuestion: 'Laquelle est la plus grande ?',
      gameEqual: 'Elles sont égales',
      gameUnsure: 'Impossible à dire',
      familyTitle: 'Portail des familles',
      familyText:
        'Chaque famille reçoit un lien privé, en lecture seule, avec les notes confirmées et les présences.',
      familyRule: 'Les notes non confirmées restent masquées.',
      familyPortal: 'Portail des familles · lien privé',
      familyQuiz: 'Quiz sur les fractions',
      familyReading: 'Carnet de lecture, semaine 3',
      familyScience: 'Projet de sciences',
      familyTest: 'Contrôle de l’unité',
      familyHidden: 'Affiché après confirmation de l’enseignant',
      familyAttendance: 'Présences ce trimestre',
      prepRow1: 'Plan de cours, du lundi au vendredi',
      prepRow2: 'Diapositives et fiches',
      prepRow3: 'E-mail aux parents',
      ready: 'Prêt',
      waiting: 'Vous attend',
      languagesEyebrow: 'Sept langues, entièrement traduites',
      languagesWrites: 'L’IA écrit dans la langue de votre choix :',
      languagesPick: 'Choisir une langue',
      pauseMotion: 'Mettre les animations en pause',
      playMotion: 'Relancer les animations',
      hello: 'Bonjour, la classe !',
      sampleTitle: 'Fiche d’exercices sur les fractions',
      toolsEyebrow: 'Fonctionne avec vos outils',
      toolsTitle: 'S’intègre à votre journée',
      toolsIntro: 'Envoyez le travail vers les outils que vos élèves ouvrent déjà.',
      toolsReady: 'Prêts à l’emploi',
      pathStep1: 'L’IA rédige',
      pathText1: 'Notes, plans et e-mails aux parents commencent en brouillon.',
      pathStep2: 'Vous relisez',
      pathText2: 'Gardez, modifiez ou supprimez.',
      pathStep3: 'Vous approuvez',
      pathText3: 'Chaque approbation est enregistrée : qui et quand.',
      pathStep4: 'Les familles le voient',
      pathText4: 'Seules les notes confirmées arrivent aux bulletins et aux portails.',
      save: '{percent} % d’économie',
      stickyText: 'Essayez tous les outils gratuitement pendant {days} jours',
    },
    video: {
      title: 'Découvrez TeacherHubPro en deux minutes',
      note: 'Narré en français, avec des sous-titres : choisissez CC dans le lecteur.',
      scriptTitle: 'Lire le texte de la vidéo',
    },
    feature: {
      lesson_planner: {
        title: 'Planificateur de cours',
        text: 'Des plans hebdomadaires qui suivent les normes de votre choix, rédigés par l’IA et modifiés par vous.',
      },
      courses: {
        title: 'Cours',
        text: 'Des cours complets avec unités, leçons, images et questions d’entraînement, rédigés par l’IA et vérifiés par vous.',
      },
      ai_assistant: {
        title: 'Assistant IA',
        text: "Fiches d'exercices, quiz, résumés et activités dans votre langue.",
      },
      presentations: {
        title: 'Présentations',
        text: "Des diapositives rédigées par l'IA, présentées en plein écran, imprimées ou envoyées vers Google Classroom.",
      },
      gradebook: {
        title: 'Carnet de notes et bulletins',
        text: 'Catégories pondérées, devoirs et bulletins en PDF avec le logo de votre école.',
      },
      attendance: {
        title: 'Présences',
        text: 'Appel quotidien avec retards, absences justifiées et rapports.',
      },
      assignments: {
        title: 'Évaluations en ligne et correction par IA',
        text: "Créez des questions ou importez une évaluation en PDF ; les élèves répondent depuis un lien ; vous confirmez les notes suggérées par l'IA.",
      },
      games: {
        title: 'Jeux et jeux en direct',
        text: 'Des jeux éducatifs dans de nombreux modes, et des jeux en direct en classe que les élèves rejoignent avec un code PIN.',
      },
      learning: {
        title: "Parcours d'apprentissage",
        text: "Des leçons rédigées par l'IA avec des vérifications, attribuées aux élèves via des liens privés.",
      },
      interventions: {
        title: 'Soutien et interventions',
        text: 'Voyez qui a besoin d’aide, approuvez un plan de soutien et vérifiez s’il a marché.',
      },
      families: {
        title: 'Portail des familles',
        text: 'Chaque famille reçoit un lien privé, en lecture seule, vers les notes confirmées et les présences.',
      },
      command_center: {
        title: 'Centre de commande',
        text: "Les classes du jour, ce qu'il reste à noter, les élèves qui pourraient avoir besoin d'aide, et des suggestions.",
      },
      prep_agent: {
        title: 'Agent de préparation',
        text: "Une phrase devient une semaine : plan, diapositives, fiches d'exercices, un quiz du vendredi et un e-mail aux parents à relire.",
      },
      schools: {
        title: 'Pour les écoles',
        text: "Les administrateurs d'école gèrent les utilisateurs et les rôles ; import en masse des enseignants et des élèves.",
      },
    },
    featuresPage: {
      howTitle: 'Comment ça marche',
      pointsTitle: 'Ce que vous obtenez',
      relatedTitle: 'Fonctionnalités associées',
      tourLink: 'Voir chaque étape dans la visite guidée',
      faqTitle: 'Questions fréquentes',
      metaTitle: 'Fonctionnalités | TeacherHubPro',
      metaDescription:
        'Planification des cours, outils d’IA, notes, interventions, présences et familles, dans un système d’exploitation éducatif intelligent.',
      title: 'Fonctionnalités',
      intro: 'Tout fonctionne ensemble, du premier plan de cours à la famille à la maison.',
      learnMore: 'En savoir plus sur {feature}',
      allFeatures: 'Toutes les fonctionnalités',
    },
    included: {
      title: 'Tout est inclus',
      intro: 'Toutes les fonctionnalités de TeacherHubPro aujourd’hui, en une seule liste.',
      prepAgent:
        'Agent de préparation : une phrase devient une semaine de plans de cours, diaporamas, fiches d’exercices, un quiz du vendredi et un e-mail aux parents, prêts à être relus',
      planner:
        'Planificateur de cours IA avec les normes Common Core, de Porto Rico et du Texas, les listes disponibles pour le Washington, le New Jersey et le Montana, ou celle de votre école, en présentation simple ou classique',
      courses:
        'Cours : des cours complets avec unités et leçons selon vos normes, avec lectures, images et questions d’entraînement rédigées par l’IA, partagés par des liens privés',
      assistant:
        'Assistant IA pour fiches d’exercices, quiz, résumés et activités, avec un soutien pour les élèves allophones (ESL)',
      presentations:
        'Présentations IA à projeter en plein écran, imprimer, télécharger en PowerPoint ou envoyer vers Google Classroom',
      tests:
        'Évaluations en ligne auxquelles les élèves répondent via un lien privé ; rédigez les questions ou importez une évaluation PDF',
      aiGrading:
        'Correction IA des réponses ouvertes, sous forme de suggestions que l’enseignant confirme',
      gradebook: 'Carnet de notes pondéré et bulletins PDF avec le logo de votre école',
      attendance: 'Appel quotidien avec retards, absences justifiées et rapports',
      games:
        'Jeux éducatifs dans de nombreux modes, et jeux en direct que les élèves rejoignent avec un code PIN',
      learning:
        'Parcours d’apprentissage : leçons rédigées par l’IA avec vérifications, attribuées via des liens privés',
      families:
        'Portail familles : un lien privé en lecture seule vers les notes confirmées et les présences, plus un point hebdomadaire par e-mail',
      interventions:
        'Soutien et interventions : des groupes selon le niveau sur chaque norme, des plans de soutien rédigés par l’IA que vous approuvez et des contrôles de suivi avec les scores avant et après',
      commandCenter:
        'Centre de commande : les cours du jour, ce qu’il reste à corriger et les élèves qui pourraient avoir besoin d’aide',
      subPacket: 'Dossiers pour les remplaçants',
      listen: 'Écouter : plans et supports lus à voix haute',
      google:
        'Intégration Google : connexion avec Google, Google Classroom (import des listes, publication de devoirs, documents Word et présentations), quiz Google Forms et fichiers dans votre propre Google Drive',
      canva:
        'Canva : ouvrez vos présentations et fiches dans votre propre compte Canva comme designs modifiables',
      microsoft:
        'Microsoft OneDrive : enregistrez vos présentations en PowerPoint et vos fiches en Word dans votre propre OneDrive',
      teams:
        'Microsoft Teams, pour les écoles qui utilisent Teams en classe : sur demande, importez les listes de classe depuis une classe Teams et partagez-y des devoirs. L’administrateur informatique de votre école approuve la connexion une seule fois.',
      languages:
        'Sept langues : anglais, espagnol, français, portugais, allemand, italien et chinois ; l’IA écrit dans la langue choisie',
      privacy:
        'Pas de comptes élèves ni parents : des liens privés stockés uniquement sous forme de hachage, révocables et qui expirent ; conçu pour FERPA et COPPA',
      aiDrafts:
        'L’IA suggère, l’enseignant décide : notes, analyses et e-mails aux parents restent des brouillons jusqu’à votre validation',
      schools:
        'Pour les écoles et les districts : pages d’administration, rôles et import groupé des enseignants et des élèves',
      audiences: 'Pour les enseignants, les écoles, les tuteurs et l’instruction en famille',
    },
    features: {
      'prep-agent': {
        faq1Q: 'Combien de temps cela prend-il ?',
        faq1A:
          'L’agent travaille en arrière-plan et affiche sa progression étape par étape : le plan, puis les diapositives et les fiches, le quiz et l’e-mail. La page se met à jour automatiquement, vous pouvez donc continuer à travailler.',
        faq2Q: 'Les brouillons peuvent-ils contenir des erreurs ?',
        faq2A:
          'Oui. Les brouillons de l’IA peuvent contenir des erreurs, c’est pourquoi vous relisez chacun d’eux avant de publier. Les codes des normes viennent des listes officielles, et chaque fiche peut être appuyée sur des sources fiables en un clic.',
        faq3Q: 'Que se passe-t-il après la publication ?',
        faq3A:
          'Chaque brouillon que vous avez gardé est enregistré dans votre compte, et vous pouvez le modifier dans son éditeur habituel, comme tout ce que vous créez vous-même.',
        faq4Q: 'Et si l’agent s’arrête avant d’avoir terminé ?',
        faq4A:
          'Appuyez sur Reprendre pour continuer là où il s’est arrêté, ou sur Réessayer pour relancer la préparation depuis le début.',
        metaDescription:
          'Écrivez une phrase sur la semaine prochaine. L’Agent de préparation rédige plan, diapositives, fiches, quiz du vendredi et e-mail aux parents.',
        metaTitle: 'Agent de préparation : une semaine en une phrase',
        title: 'Agent de préparation',
        description:
          'Une phrase devient une semaine : plan, diapositives, fiches d’exercices, un quiz du vendredi et un e-mail aux parents à relire.',
        intro:
          'Écrivez une phrase sur la semaine prochaine. L’Agent de préparation rédige toute la semaine pendant que vous faites autre chose, et rien ne part sans votre accord.',
        p1Title: 'Une phrase, une semaine complète',
        p1Text:
          'Choisissez la classe, la semaine et le nombre de cours. Indiquez ce que couvre la semaine, par exemple « Unité 3 d’histoire : la guerre de Sécession », puis choisissez la matière, le niveau et la langue des brouillons.',
        p2Title: 'Tout ce dont la semaine a besoin',
        p2Text:
          'Un plan hebdomadaire, des diapositives et une fiche pour chaque cours, un quiz du vendredi classé dans la catégorie du carnet de notes de votre choix, et un e-mail pour les familles. Laissez de côté ce dont vous n’avez pas besoin.',
        p3Title: 'Vous approuvez avant tout envoi',
        p3Text:
          'Cochez ce que vous gardez, relisez chaque brouillon et modifiez l’e-mail aux familles. Rien n’est publié ni envoyé avant votre approbation.',
        p4Title: 'Les familles dans leur propre langue',
        p4Text:
          'L’IA peut traduire l’e-mail aux familles dans la langue de chacune. Vous vérifiez chaque traduction avant l’envoi ; les familles sans traduction reçoivent votre e-mail tel que vous l’avez écrit.',
      },
      games: {
        faq1Q: 'Les élèves ont-ils besoin d’un compte ?',
        faq1A:
          'Non. Dans un jeu en direct, ils rejoignent la partie avec un code PIN et choisissent leur nom dans votre liste de classe. Pour s’entraîner à leur rythme, ils jouent depuis leur lien privé d’élève.',
        faq2Q: 'Les jeux peuvent-ils compter comme notes ?',
        faq2A:
          'Oui, si vous le souhaitez. Les parties jouées depuis le lien de l’élève peuvent compter selon la meilleure tentative, la première tentative ou la moyenne des tentatives, et ces notes attendent votre confirmation. Les jeux en direct servent à l’entraînement et ne deviennent jamais des notes.',
        faq3Q: 'Les élèves peuvent-ils jouer sur téléphone ?',
        faq3A:
          'Oui. Les jeux fonctionnent dans le navigateur sur téléphone, tablette et ordinateur, sans rien à installer.',
        faq4Q: 'Dans quelles langues les jeux peuvent-ils être ?',
        faq4A:
          'L’IA rédige le contenu des jeux dans la langue de votre choix : anglais, espagnol, français, portugais, allemand, italien ou chinois.',
        metaDescription:
          'Onze modes de jeu avec une explication pour chaque réponse, le suivi des normes et des jeux en direct que les élèves rejoignent avec un code PIN.',
        metaTitle: 'Jeux éducatifs et jeux en direct en classe',
        title: 'Jeux et jeux en direct',
        description:
          'Des jeux éducatifs dans de nombreux modes, et des jeux en direct en classe que les élèves rejoignent avec un code PIN.',
        intro:
          'Transformez n’importe quel thème en jeu en quelques minutes, puis jouez ensemble sur le grand écran ou laissez les élèves s’entraîner en autonomie.',
        p1Title: 'Onze modes de jeu',
        p1Text:
          'Quiz, contre la montre, vrai ou faux, textes à trous, cartes mémoire, association, memory, mots mêlés, mots croisés, séquence et trier en groupes. Rédigez les questions vous-même ou laissez l’IA les préparer.',
        p2Title: 'Un « pourquoi » pour chaque réponse',
        p2Text:
          'Après une partie, les élèves voient ce qu’ils ont manqué, avec la bonne réponse et une courte explication. L’IA peut rédiger les explications, que vous relisez et modifiez.',
        p3Title: 'Des jeux en direct sur le grand écran',
        p3Text:
          'Les élèves rejoignent la partie avec un code PIN à 6 chiffres et touchent leur nom dans votre liste de classe. Ils répondent sur leur propre appareil, avec des points pour la rapidité et les séries, et le grand écran montre comment la classe a répondu.',
        p4Title: 'Couverture des normes',
        p4Text:
          'Associez les questions à des normes et voyez les résultats de la classe pour chacune, avec un clic pour réexpliquer ce qui demande plus de travail.',
      },
      'learning-paths': {
        faq1Q: 'Les scores des vérifications vont-ils dans le carnet de notes ?',
        faq1A:
          'Non. Les parcours d’apprentissage servent uniquement à l’entraînement : les scores des vérifications ne vont jamais dans le carnet de notes.',
        faq2Q: 'Puis-je imprimer un parcours ?',
        faq2A: 'Oui. Imprimez n’importe quel parcours, avec son corrigé si vous le souhaitez.',
        faq3Q: 'Qu’est-ce qui est envoyé à l’IA ?',
        faq3A:
          'Seulement ce dont la tâche a besoin. Les consignes et les travaux des élèves ne sont jamais enregistrés dans les journaux, et l’analyse de l’élève est rédigée à partir de chiffres uniquement.',
        faq4Q: 'Que devient un ancien parcours ?',
        faq4A:
          'Quand vous attribuez un nouveau parcours dans une matière, le parcours précédent de l’élève dans cette matière est archivé : l’élève voit toujours le parcours actuel.',
        metaDescription:
          'De courtes leçons avec vérifications, rédigées par l’IA au niveau de chaque élève, relues par l’enseignant et attribuées via un lien privé.',
        metaTitle: 'Parcours d’apprentissage personnalisés pour chaque élève',
        title: 'Parcours d’apprentissage',
        description:
          'Des leçons rédigées par l’IA avec des vérifications, attribuées aux élèves via des liens privés.',
        intro:
          'Proposez à chaque élève une courte série de leçons à son niveau, et repérez qui pourrait avoir besoin d’aide avant que cela se voie dans les notes.',
        p1Title: 'Rédigé pour chaque élève',
        p1Text:
          'Choisissez un élève ou toute la classe, la matière, le niveau et le nombre de leçons. L’IA rédige un parcours par élève, à son niveau ; laissez le thème vide pour reprendre là où en est chaque élève.',
        p2Title: 'Vous relisez avant que les élèves le voient',
        p2Text:
          'Modifiez la lecture, l’objectif et chaque question de vérification, puis attribuez le parcours. Il n’apparaît sur le lien privé de l’élève qu’une fois attribué.',
        p3Title: 'S’adapte à leurs progrès',
        p3Text:
          'Les élèves lisent chaque leçon, répondent à une courte vérification et voient leur score. Le parcours suivant s’adapte à leurs résultats, sur cinq niveaux dans chaque matière.',
        p4Title: 'Analyses des élèves',
        p4Text:
          'La page de chaque élève rassemble les notes, les présences et les observations, et un résumé de l’IA suggère des pistes que vous pouvez envisager.',
      },
      'command-center': {
        faq1Q: 'Faut-il le configurer ?',
        faq1A:
          'Non. Il se remplit à partir de vos classes, emplois du temps, présences, devoirs et plans de cours à mesure que vous utilisez TeacherHubPro.',
        faq2Q: 'Qui voit la liste des élèves qui pourraient avoir besoin d’aide ?',
        faq2A:
          'Elle n’apparaît que dans l’application de l’enseignant. Les élèves et les familles ne la voient jamais.',
        faq3Q: 'Qu’est-ce qu’Élève 360 ?',
        faq3A:
          'Une page par élève avec sa moyenne, ses présences, les travaux manquants, une chronologie et vos notes privées.',
        faq4Q: 'Fonctionne-t-il sur téléphone ?',
        faq4A:
          'Oui. TeacherHubPro fonctionne dans le navigateur sur téléphone, tablette et ordinateur.',
        metaDescription:
          'Classes du jour, présences, travaux à corriger, élèves qui pourraient avoir besoin d’aide et cours de la semaine, sur un seul tableau de bord.',
        metaTitle: 'Centre de commande : votre journée sur un seul écran',
        title: 'Centre de commande',
        description:
          'Les classes du jour, ce qu’il reste à corriger, les élèves qui pourraient avoir besoin d’aide, et des suggestions.',
        intro:
          'Les classes du jour, l’appel, les travaux à noter, les élèves qui pourraient avoir besoin d’aide et vos prochaines leçons, réunis sur un seul écran.',
        p1Title: 'Les classes du jour',
        p1Text:
          'Chaque classe qui a cours aujourd’hui, avec son créneau, son nombre d’élèves et l’état de l’appel, plus un bouton pour le faire.',
        p2Title: 'Ce qu’il reste à corriger',
        p2Text:
          'Les travaux rendus qui vous attendent, les devoirs sans note et ce qui est en retard, chacun à un clic.',
        p3Title: 'Les élèves qui pourraient avoir besoin d’aide',
        p3Text:
          'Une liste établie à partir des notes faibles et insuffisantes, des travaux manquants, des absences et des retards, pour que vous puissiez agir tôt. C’est un signal pour vous, jamais une étiquette visible par les élèves ou les familles.',
        p4Title: 'Suggestions et prochaines étapes',
        p4Text:
          'Des suggestions classées urgentes, bientôt ou quand vous pouvez, vos cours des 7 prochains jours, et un rappel quand une préparation hebdomadaire est prête à être relue.',
      },
      'online-tests': {
        faq1Q: 'Les élèves voient-ils la note suggérée par l’IA ?',
        faq1A:
          'Non. Une suggestion reste un brouillon jusqu’à ce que vous la confirmiez ou la modifiiez. Seules les notes confirmées arrivent au carnet de notes, aux bulletins et aux familles.',
        faq2Q: 'Mon PDF téléversé est-il conservé ?',
        faq2A: 'Non. Le PDF est supprimé dès que ses questions ont été lues.',
        faq3Q: 'Et si un élève partage son lien ?',
        faq3A:
          'Désactivez le lien ou remplacez-le par un nouveau. L’ancien lien cesse de fonctionner immédiatement.',
        faq4Q: 'Les travaux des élèves sont-ils envoyés à l’IA ?',
        faq4A:
          'Seulement ce dont la correction a besoin. Les noms des élèves ne sont pas envoyés quand ils ne sont pas nécessaires, et les consignes et les travaux des élèves ne sont pas enregistrés dans les journaux.',
        metaDescription:
          'Transformez une évaluation PDF en devoir en ligne, partagez-la via des liens privés d’élève et confirmez les notes suggérées par l’IA.',
        metaTitle: 'Évaluations en ligne avec suggestions de notes par IA',
        title: 'Évaluations en ligne et correction par IA',
        description:
          'Créez des questions ou importez une évaluation en PDF ; les élèves répondent depuis un lien ; vous confirmez les notes suggérées par l’IA.',
        intro:
          'Transformez l’évaluation que vous avez déjà en devoir en ligne, et consacrez votre temps de correction aux réponses qui ont besoin de vous.',
        p1Title: 'Du PDF à l’évaluation en ligne',
        p1Text:
          'Téléversez une fiche ou une évaluation en PDF. L’IA en extrait les questions dans un éditeur où vous vérifiez chacune avant d’enregistrer. Ou rédigez les questions vous-même.',
        p2Title: 'Des liens privés pour les élèves',
        p2Text:
          'Chaque élève reçoit un lien privé, sans compte ni mot de passe. Chaque réponse est rattachée au bon élève de votre liste de classe, et vous pouvez remplacer ou désactiver un lien à tout moment.',
        p3Title: 'Sur tout appareil, avec lecture à voix haute',
        p3Text:
          'Les élèves répondent sur téléphone, tablette ou ordinateur, puis rendent leur travail. Les questions peuvent être lues à voix haute pour les élèves qui apprennent mieux en écoutant.',
        p4Title: 'L’IA suggère, vous décidez',
        p4Text:
          'Les questions à choix se corrigent automatiquement. Pour les réponses rédigées, l’IA suggère une note et un commentaire, et rien ne compte tant que vous ne les avez pas confirmés ou modifiés.',
      },
      interventions: {
        faq1Q: 'Comment sait-il qui a besoin d’aide ?',
        faq1A:
          'Avec des règles fixes, pas avec l’IA. Ajoutez des normes à vos questions et confirmez les notes. Les derniers devoirs sur une norme fixent chaque niveau : 80 % ou plus, c’est acquis ; de 70 à 79 %, à entraîner ; moins de 70 %, à réenseigner.',
        faq2Q: 'L’IA voit-elle le nom de mes élèves ?',
        faq2A:
          'Non. Pour rédiger un plan de soutien, elle voit la norme, la taille du groupe, sa fourchette de scores, les questions les plus manquées et les domaines où quelqu’un a des aides, jamais les noms.',
        faq3Q: 'Et s’il n’y a pas assez d’informations sur un élève ?',
        faq3A:
          'L’élève est indiqué comme n’ayant pas encore assez de preuves jusqu’à ce que vous confirmiez d’autres notes sur cette norme. TeacherHubPro ne devine jamais un niveau.',
        faq4Q: 'TeacherHubPro pose-t-il un diagnostic ?',
        faq4A:
          'Non. Vous choisissez ce qui aide un élève et notez ce que vous observez. Il ne donne jamais de diagnostic ni d’étiquette, et chaque décision vous revient.',
        metaDescription:
          'Voyez qui a besoin d’aide sur chaque norme, approuvez un plan de soutien rédigé par l’IA et comparez les scores avant et après pour vérifier l’effet.',
        metaTitle: 'Interventions et plans de soutien pour les élèves',
        title: 'Soutien et interventions',
        description:
          'Des groupes par niveau, des plans de soutien que vous approuvez et un contrôle qui montre s’ils ont marché.',
        intro:
          'Voyez quels élèves ont besoin d’aide, agissez avec un plan que vous approuvez et vérifiez s’il a marché.',
        p1Title: 'Voir qui a besoin de quoi',
        p1Text:
          'Les notes confirmées répartissent la classe pour chaque norme : soutien ciblé, renforcement ou approfondissement, avec les preuves de chaque niveau.',
        p2Title: 'Un plan prêt à l’emploi',
        p2Text:
          'L’IA rédige un objectif, une stratégie et des activités minutées pour le groupe. Vous le modifiez et l’approuvez, puis créez sa fiche, son quiz ou son jeu.',
        p3Title: 'Des aides, pas des étiquettes',
        p3Text:
          'Activez les outils dont un élève a besoin, comme des lettres faciles à lire, une question à la fois et la lecture à voix haute, ou donnez une version adaptée d’un devoir ou d’un jeu.',
        p4Title: 'Vérifier si cela a marché',
        p4Text:
          'Choisissez un contrôle de suivi pour comparer le score de chaque élève avant et après le plan, puis notez le résultat.',
      },
      'family-portal': {
        faq1Q: 'Les familles ont-elles besoin d’un compte ?',
        faq1A:
          'Non. Chaque famille reçoit un lien privé, que vous pouvez remplacer ou désactiver à tout moment.',
        faq2Q: 'Dans quelles langues le portail est-il disponible ?',
        faq2A:
          'Anglais, espagnol, français, portugais, allemand, italien et chinois. Les annonces et les points hebdomadaires peuvent aussi être envoyés par e-mail à chaque famille dans sa langue.',
        faq3Q: 'Les familles peuvent-elles voir les notes suggérées par l’IA ?',
        faq3A: 'Non. Les familles ne voient que les notes que vous avez confirmées.',
        faq4Q: 'Puis-je imprimer la liste des personnes autorisées à venir chercher un enfant ?',
        faq4A:
          'Oui. Enregistrez les parents et les contacts d’urgence de chaque enfant et imprimez la liste des personnes autorisées. Les familles vérifient la leur dans le portail, avec les numéros de téléphone partiellement masqués.',
        metaDescription:
          'Les familles voient notes confirmées, présences, actualités de l’école, formulaires et messages via un lien privé, sans compte.',
        metaTitle: 'Portail des familles : notes, présences et actualités',
        title: 'Portail des familles',
        description:
          'Chaque famille reçoit un lien privé, en lecture seule, vers les notes confirmées et les présences.',
        intro:
          'Associez les familles aux apprentissages : notes confirmées, nouvelles de l’école, messages et idées à essayer à la maison, dans leur langue et sans compte.',
        p1Title: 'Notes et présences',
        p1Text:
          'Chaque famille voit les notes confirmées et les présences de son enfant. Les notes suggérées par l’IA n’apparaissent jamais avant votre confirmation.',
        p2Title: 'Les actualités de l’école au même endroit',
        p2Text:
          'Les annonces, le calendrier scolaire des 90 prochains jours, le menu de la cantine avec les informations sur les allergènes, ainsi que les formulaires et les autorisations parentales, le tout dans le portail.',
        p3Title: 'Signatures et consentements',
        p3Text:
          'Les familles signent formulaires, autorisations parentales et bulletins depuis leur téléphone en tapant leur nom. Vous voyez qui a répondu, relancez les autres et téléchargez le registre.',
        p4Title: 'Messages avec l’enseignant',
        p4Text:
          'Les familles écrivent à l’enseignant de leur enfant depuis le portail, et l’enseignant répond dans l’application. Les e-mails indiquent seulement qu’un message attend, jamais son contenu.',
      },
      courses: {
        faq1Q: 'Puis-je utiliser mes propres normes ?',
        faq1A:
          'Oui. Choisissez la liste de normes du cours, y compris celle de votre école. L’IA n’utilise que de vrais codes de cette liste.',
        faq2Q: 'Les questions d’entraînement comptent-elles dans la note ?',
        faq2A:
          'Non. C’est seulement de l’entraînement, et les élèves voient les bonnes réponses après avoir terminé la leçon.',
        faq3Q: 'Combien d’images l’IA peut-elle créer ?',
        faq3A:
          'Jusqu’à 30 illustrations par enseignant chaque mois. Les schémas et vos propres images n’ont pas de limite mensuelle.',
        faq4Q: 'Puis-je réutiliser un cours l’année prochaine ?',
        faq4A:
          'Oui. Copiez le cours pour une autre classe ou une autre année, puis changez ce que vous voulez.',
        metaDescription:
          'Créez un cours complet à partir d’un titre : l’IA prépare unités, leçons, images et questions d’entraînement selon vos normes, et vous vérifiez tout.',
        metaTitle: 'Créateur de cours avec IA pour enseignants',
        title: 'Cours',
        description:
          'Des cours complets avec images et questions d’entraînement, partagés par lien privé.',
        intro:
          'Créez un cours complet à partir d’un seul titre. L’IA propose les unités et les leçons, et vous décidez de ce que voient les élèves.',
        p1Title: 'Un cours complet à partir d’un titre',
        p1Text:
          'Écrivez un titre et choisissez la matière et le niveau. L’IA propose les unités et les leçons avec les normes de votre liste, ou vous écrivez les vôtres.',
        p2Title: 'Des leçons avec images et entraînement',
        p2Text:
          'L’IA rédige la lecture, une illustration et des questions d’entraînement. Vous pouvez aussi dessiner un schéma, importer votre image et ajouter vos présentations, devoirs et jeux.',
        p3Title: 'Vous vérifiez d’abord',
        p3Text:
          'Une leçon rédigée par l’IA reste masquée jusqu’à ce que vous disiez qu’elle est prête. Ajoutez des sources fiables en un clic, ou les vôtres.',
        p4Title: 'Voyez qui a terminé',
        p4Text:
          'Les élèves ouvrent le cours par un lien privé et avancent leçon par leçon. Vous voyez qui a terminé chacune et qui peut avoir besoin d’aide.',
      },
      'lesson-planning': {
        faq1Q: 'Quelles normes puis-je utiliser ?',
        faq1A:
          'Le Common Core, Porto Rico et le Texas. Aussi l’anglais, les mathématiques et les études sociales pour le Washington ; l’anglais et les mathématiques pour le New Jersey ; et les études sociales et l’informatique pour le Montana. Dans tout autre État, utilisez le Common Core ou ajoutez la liste de votre école. Les codes viennent des listes officielles, et l’IA n’en invente jamais.',
        faq2Q: 'Puis-je imprimer mes plans ?',
        faq2A:
          'Oui. Choisissez une présentation de plan simple ou classique, puis imprimez-la ou enregistrez-la en PDF. Vous pouvez aussi enregistrer vos propres modèles et dupliquer une semaine.',
        faq3Q: "Et si le brouillon de l'IA ne me convient pas ?",
        faq3A:
          "Modifiez n'importe quelle partie, demandez un nouveau brouillon ou rédigez le plan vous-même. Rien n'est enregistré tant que vous ne l'enregistrez pas.",
        faq4Q: 'Peut-il préparer toute une semaine pour moi ?',
        faq4A:
          "Oui. L'Agent de préparation transforme une phrase sur la semaine prochaine en plans, diapositives, fiches, un quiz du vendredi et un e-mail aux familles, le tout en brouillons à relire.",
        metaDescription:
          'Des plans hebdomadaires avec les normes Common Core, de Porto Rico, du Texas, du Washington, du New Jersey ou du Montana, rédigés par l’IA.',
        metaTitle: "Planification des cours avec l'IA et les normes",
        title: 'Planification des cours',
        description:
          'Des plans hebdomadaires avec les normes Common Core, de Porto Rico, du Texas, du Washington, du New Jersey ou du Montana, rédigés par l’IA.',
        intro:
          'Planifiez une semaine en quelques minutes, suivez vos normes et voyez toute l’année sur une carte : planifié, enseigné, évalué et acquis.',
        p1Title: "Plans hebdomadaires et plans d'anglais conversationnel",
        p1Text:
          'Objectifs, compétences, normes et activités jour par jour, dans le format que les enseignants utilisent déjà.',
        p2Title: "L'IA propose, vous décidez",
        p2Text:
          "Demandez un brouillon pour votre matière, votre niveau et votre thème ; rien n'est enregistré tant que vous ne l'avez pas modifié et enregistré.",
        p3Title: 'De vrais codes de normes',
        p3Text:
          'Les codes viennent de la liste officielle que vous choisissez ou de celle de votre école. Ils sont vérifiés, jamais inventés.',
        p4Title: 'Modèles, dossiers et impression',
        p4Text:
          'Enregistrez des modèles, rangez vos plans dans des dossiers, dupliquez une semaine, consultez un calendrier, et imprimez ou enregistrez en PDF.',
      },
      gradebook: {
        faq1Q: 'Puis-je utiliser les catégories de notes de mon école ?',
        faq1A:
          'Oui. Définissez vos propres catégories et pondérations pour chaque classe, ou partez des catégories standard. Les moyennes suivent ces pondérations.',
        faq2Q: 'Que voient les familles ?',
        faq2A:
          "Uniquement les notes que vous avez validées. Les notes proposées par l'IA restent des brouillons jusqu'à votre accord, elles n'arrivent donc jamais sur les bulletins ni dans les liens des familles.",
        faq3Q: 'Que contient un bulletin ?',
        faq3A:
          'Les notes de chaque élève pour le semestre, avec le logo de votre école et vos commentaires, dans un PDF à imprimer ou à partager.',
        faq4Q: 'Est-ce compatible avec les tests en ligne ?',
        faq4A:
          "Oui. Les questions fermées sont corrigées automatiquement, l'IA propose des notes pour les réponses ouvertes, et les notes que vous validez vont dans le carnet de notes.",
        metaDescription:
          "Un carnet de notes avec catégories pondérées et devoirs, qui transforme les notes validées par l'enseignant en bulletins PDF pour chaque élève.",
        metaTitle: 'Carnet de notes et bulletins scolaires',
        title: 'Carnet de notes et bulletins',
        description: 'Catégories pondérées, devoirs, notes et bulletins en PDF.',
        intro:
          'Des notes calculées comme votre école les compte, qui montrent les progrès de chaque élève sur chaque norme que vous évaluez.',
        p1Title: 'Catégories pondérées',
        p1Text:
          'Définissez les catégories et leurs poids par classe, ou partez des catégories standard.',
        p2Title: 'De vrais points, de vraies moyennes',
        p2Text:
          'Chaque devoir garde son propre maximum, et les moyennes utilisent les poids des catégories.',
        p3Title: 'Bulletins',
        p3Text:
          "Des bulletins en PDF par semestre, avec le logo de votre école et les commentaires de l'enseignant.",
        p4Title: 'Uniquement les notes confirmées',
        p4Text:
          "Les notes suggérées par l'IA restent des brouillons ; les bulletins et les familles ne voient que les notes que vous avez confirmées.",
      },
      attendance: {
        faq1Q: "Combien de temps prend l'appel ?",
        faq1A:
          'Quelques secondes. Tout le monde est présent par défaut : vous marquez seulement les absents, les retards et les absences justifiées, avec les minutes de retard et une note si besoin.',
        faq2Q: "Puis-je corriger une erreur après l'envoi ?",
        faq2A:
          'Oui. Une journée envoyée est verrouillée pour éviter les modifications par erreur. Rouvrez-la, corrigez-la et renvoyez-la.',
        faq3Q: 'Un retard compte-t-il comme une absence ?',
        faq3A:
          'Non. Un retard compte comme présent dans le taux de présence, et le rapport de chaque élève montre les retards et les absences séparément.',
        faq4Q: 'Les familles voient-elles les présences ?',
        faq4A:
          'Oui. Le lien privé du portail des familles montre les présences de leur enfant avec les notes que vous avez validées.',
        metaDescription:
          'Appel quotidien avec présent, absent, en retard et absence justifiée, et rapports.',
        metaTitle: 'Suivi des présences au quotidien en classe',
        title: 'Présences',
        description:
          'Appel quotidien avec présent, absent, en retard et absence justifiée, et rapports.',
        intro: "Faites l'appel en quelques secondes et repérez les tendances dans le temps.",
        p1Title: "Une feuille d'appel rapide",
        p1Text:
          'Tout le monde est présent par défaut ; marquez les autres, avec les minutes de retard et des notes.',
        p2Title: 'Valider et rouvrir',
        p2Text: "Une journée validée est verrouillée jusqu'à ce que vous la rouvriez.",
        p3Title: 'Rapports',
        p3Text:
          'Les totaux et le taux de présence de chaque élève sur les jours que vous choisissez.',
        p4Title: 'Alimente le Centre de commande',
        p4Text:
          'Les absences et les retards comptent pour la liste des élèves à risque sur votre tableau de bord.',
      },
      'ai-tools': {
        faq1Q: "Que peut créer l'IA ?",
        faq1A:
          "Des fiches d'exercices, des quiz, des résumés, des activités, des plans de cours, des diapositives, du contenu de jeux et des leçons de parcours, dans la langue de votre choix.",
        faq2Q: "L'IA note-t-elle mes élèves ?",
        faq2A:
          'Non. Elle propose une note et un commentaire pour les réponses ouvertes. Vous validez ou modifiez chacune, et seules les notes validées comptent.',
        faq3Q: "Des informations sur les élèves sont-elles envoyées à l'IA ?",
        faq3A:
          'Seulement ce dont la tâche a besoin. Les noms des élèves ne sont pas envoyés quand ils ne sont pas nécessaires, et les consignes et les travaux des élèves ne sont pas enregistrés dans les journaux.',
        faq4Q: 'Peut-il transformer mon test papier en test en ligne ?',
        faq4A:
          "Oui. Téléversez le test en PDF. L'IA le découpe en questions que vous relisez avant que les élèves les voient, et le PDF est supprimé une fois lu.",
        metaDescription:
          "Fiches d'exercices, quiz, résumés, activités, diapositives, jeux et suggestions de notes.",
        metaTitle: "Outils d'IA pour fiches, quiz et diapositives",
        title: "Outils d'IA",
        description:
          "Fiches d'exercices, quiz, résumés, activités, diapositives, jeux et suggestions de notes.",
        intro:
          'Une IA qui part de votre sujet, de votre niveau et de vos normes, et vous laisse toutes les décisions.',
        p1Title: 'Assistant IA',
        p1Text:
          "Fiches d'exercices, quiz, résumés de thèmes, activités et plans de cours dans la langue de votre choix. Appuyez n’importe quelle fiche sur des sources fiables en un clic.",
        p2Title: "Du PDF à l'évaluation en ligne",
        p2Text:
          "Téléversez une évaluation en PDF ; l'IA la découpe en questions que vous relisez avant que les élèves ne les voient.",
        p3Title: 'Suggestions de notes',
        p3Text:
          "L'IA suggère des notes et des commentaires pour les réponses ouvertes ; vous confirmez ou modifiez chacun d'eux.",
        p4Title: 'Écouter',
        p4Text:
          'Faites lire le texte à voix haute pour les élèves qui apprennent mieux en écoutant.',
      },
      presentations: {
        faq1Q: "Puis-je modifier les diapositives créées par l'IA ?",
        faq1A:
          "Oui. Modifiez n'importe quel texte, choisissez des mises en page titre, contenu, deux colonnes ou citation, et ajoutez thèmes, emojis et transitions.",
        faq2Q: 'Puis-je les utiliser dans Google Slides, Canva ou PowerPoint ?',
        faq2A:
          'Envoyez une présentation à un cours Google Classroom en Google Slides, ouvrez-la dans votre propre compte Canva comme design modifiable, ou enregistrez-la sur OneDrive en PowerPoint.',
        faq3Q: 'Puis-je présenter depuis TeacherHubPro ?',
        faq3A:
          'Oui. Présentez en plein écran dans le navigateur, présentez en direct pendant que les élèves répondent sur leur propre appareil, ou imprimez une diapositive par page.',
        faq4Q: 'Dans quelles langues peuvent être les diapositives ?',
        faq4A:
          "L'IA rédige les diapositives dans la langue de votre choix : anglais, espagnol, français, portugais, allemand, italien ou chinois.",
        metaDescription:
          "Des diapositives rédigées par l'IA, modifiées, présentées, imprimées ou envoyées vers Google Classroom.",
        metaTitle: "Présentations et diapositives avec l'IA pour la classe",
        title: 'Présentations',
        description:
          "Des diapositives rédigées par l'IA, modifiées, présentées, imprimées ou envoyées vers Google Classroom.",
        intro: 'Préparez un diaporama pour le cours de demain en quelques minutes.',
        p1Title: "Rédigée par l'IA ou partie de zéro",
        p1Text: "Indiquez un thème, une matière et un niveau, ou partez d'un diaporama vide.",
        p2Title: 'Mises en page et thèmes',
        p2Text:
          'Mises en page titre, contenu, deux colonnes et citation, emoji, thèmes et transitions.',
        p3Title: 'Présenter en direct, les élèves répondent',
        p3Text:
          'Présentez en plein écran pendant que les élèves rejoignent le cours avec un code PIN et répondent sur leur propre appareil : sondages, nuages de mots, vérifications rapides et dessins. Ensuite, l’IA peut rédiger un résumé de ce que la classe n’a pas compris.',
        p4Title: 'Google Slides dans Classroom',
        p4Text:
          'Envoyez une présentation vers un cours Google Classroom sous forme de diaporama Google Slides que les élèves peuvent consulter.',
      },
      workflow: {
        faq1Q: 'Comment ajouter mes élèves ?',
        faq1A:
          "Importez une liste depuis un fichier CSV ou depuis Google Classroom, puis définissez l'emploi du temps de chaque classe.",
        faq2Q: "Qu'est-ce que le Centre de commande ?",
        faq2A:
          "Votre tableau de bord quotidien : les cours du jour, ce qui reste à corriger, les élèves qui pourraient avoir besoin d'aide et les prochains cours.",
        faq3Q: "Qu'est-ce qu'Élève 360 ?",
        faq3A:
          'Une page par élève avec sa moyenne, ses présences, les travaux manquants, une chronologie et vos notes privées.',
        faq4Q: "Que fait l'Agent de préparation ?",
        faq4A:
          "Vous tapez une phrase sur la semaine prochaine. Il prépare plans, diapositives, fiches, un quiz du vendredi et un e-mail aux familles, et rien n'est publié avant votre relecture. Chaque fiche peut être appuyée par des sources fiables en un clic.",
        metaDescription:
          "Classes, listes d'élèves, un tableau de bord quotidien, Élève 360 et l'Agent de préparation.",
        metaTitle: 'Un fonctionnement pensé pour les enseignants',
        title: 'Un fonctionnement pensé pour les enseignants',
        description:
          "Classes, listes d'élèves, un tableau de bord quotidien, Élève 360 et l'Agent de préparation.",
        intro: "Moins de clics, plus d'enseignement.",
        p1Title: "Classes et listes d'élèves",
        p1Text:
          "Des classes avec leurs horaires, et des listes d'élèves issues d'un fichier CSV ou de Google Classroom.",
        p2Title: 'Centre de commande',
        p2Text:
          "Les classes du jour, ce qu'il reste à noter, les élèves qui pourraient avoir besoin d'aide, et les prochains cours.",
        p3Title: 'Élève 360',
        p3Text:
          "La moyenne d'un élève, ses présences, les travaux manquants, une chronologie et vos notes privées.",
        p4Title: 'Agent de préparation',
        p4Text:
          'Tapez une phrase sur la semaine prochaine et relisez une semaine complète de brouillons avant de publier.',
      },
    },
    ai: {
      metaTitle: "Fonctionnalités d'IA | TeacherHubPro",
      metaDescription:
        "Ce que l'IA de TeacherHubPro rédige, ce qu'elle reçoit, et pourquoi c'est toujours l'enseignant qui décide.",
      title: "L'IA propose, les enseignants décident",
      intro:
        "Chaque fonctionnalité d'IA de TeacherHubPro produit un brouillon. Vous relisez, modifiez et approuvez avant que quoi que ce soit n'arrive aux élèves ou aux familles.",
      listTitle: "Ce que l'IA peut rédiger",
      planner: 'Des plans de cours hebdomadaires avec les codes des normes de votre choix',
      assistant: "Fiches d'exercices, quiz, résumés et activités",
      slides: 'Des diapositives de présentation',
      extractor: "Des questions d'évaluation en ligne à partir d'un PDF",
      grader: 'Des suggestions de notes et de commentaires pour les réponses ouvertes',
      games: 'Le contenu des jeux pour chaque mode de jeu',
      paths: "Des leçons de parcours d'apprentissage avec des vérifications",
      insight: "Une courte analyse des tendances d'un élève, à partir de chiffres uniquement",
      prep: "Une semaine de plans, de diapositives, de fiches d'exercices, un quiz et un e-mail aux parents",
      principlesTitle: "Comment nous utilisons l'IA",
      principle1:
        "Ce que produit l'IA reste toujours un brouillon jusqu'à ce qu'un enseignant l'approuve.",
      principle2:
        "L'IA ne reçoit que les champs dont une tâche a besoin ; les noms des élèves ne sont pas envoyés lorsqu'ils ne sont pas nécessaires.",
      principle3:
        'Les prompts, les travaux des élèves et les données personnelles ne sont pas enregistrés dans les journaux.',
      principle4: "L'IA écrit dans la langue choisie par l'enseignant.",
      principle5:
        'Appuyée par des sources : les fiches de l’Assistant IA et de l’Agent de préparation peuvent afficher des liens vers des sites web fiables et adaptés aux enfants qui appuient leurs faits, et signaler toute affirmation que ces sites ne confirment pas.',
      governance: "Lire notre page sur la gouvernance de l'IA",
    },
    useCasesPage: {
      faqTitle: 'Questions fréquentes',
      faq1Q: 'Quelle formule choisir ?',
      faq1A:
        "Un enseignant, un tuteur ou une famille qui fait l'école à la maison utilise la formule Individuelle. Les écoles choisissent la formule École à partir de 10 enseignants, et les districts la formule District à partir de 100. Toutes incluent toutes les fonctionnalités.",
      faq2Q: "Les élèves ou les parents ont-ils besoin d'un compte ?",
      faq2A:
        'Non. Les élèves ouvrent leur travail depuis des liens privés, et les familles reçoivent un lien vers le portail en lecture seule.',
      faq3Q: "Puis-je essayer avant de m'inscrire ?",
      faq3A:
        "Oui. Ouvrez une école d'exemple avec une classe fictive pendant 24 heures, sans inscription, ou commencez un essai gratuit sans carte.",
      faq4Q: 'Quelles langues sont disponibles ?',
      faq4A:
        "Anglais, espagnol, français, portugais, allemand, italien et chinois, entièrement traduits, et l'IA écrit dans la langue de votre choix.",
      metaDescription:
        "Comment enseignants, familles qui font l'école à la maison, tuteurs et écoles utilisent TeacherHubPro pour planifier, noter et partager les progrès.",
      metaTitle: 'Pour qui est TeacherHubPro : enseignants, écoles, familles',
      title: "Cas d'usage",
      intro: "TeacherHubPro, adapté à votre façon d'enseigner.",
    },
    // Courses, as the homeschool page shows them.
    homeCourses: {
      cardTitle: 'Des cours illustrés',
      cardText:
        'Un cours complet pour votre enfant : l’IA rédige les leçons avec des images et des questions d’entraînement, et vous décidez de ce qu’il voit.',
      title: 'Un cours complet pour votre enfant, prêt à enseigner',
      intro:
        'Choisissez un sujet et le niveau de votre enfant. L’IA crée le cours avec des normes, des images et des questions d’entraînement, et vous vérifiez chaque leçon.',
      faqQ: 'Puis-je créer un cours complet pour mon enfant ?',
      faqA: 'Oui. Écrivez un titre, choisissez la matière et le niveau, et l’IA propose les unités et les leçons. Elle rédige chaque leçon avec une illustration et des questions d’entraînement. Vous pouvez tout changer, utiliser vos propres images, ajouter des sources et voir les leçons terminées.',
    },
    useCases: {
      'classroom-teachers': {
        faq1Q: "Mes élèves ont-ils besoin d'un compte ?",
        faq1A:
          'Non. Les élèves ouvrent leur travail depuis un lien privé, et les familles reçoivent un lien vers le portail en lecture seule. Les liens sont stockés uniquement sous forme de hachages, expirent et peuvent être révoqués.',
        faq2Q: 'Est-ce compatible avec Google Classroom ?',
        faq2A:
          'Oui. Importez vos listes depuis Google Classroom et envoyez des présentations à un cours en Google Slides.',
        faq3Q: 'Puis-je créer des jeux de révision ?',
        faq3A:
          'Oui. Des jeux éducatifs dans de nombreux modes, et des jeux en direct que les élèves rejoignent avec un code PIN.',
        faq4Q: 'De quelle formule ai-je besoin ?',
        faq4A:
          "Un enseignant utilise la formule Individuelle, mensuelle ou annuelle. Toutes les formules incluent toutes les fonctionnalités, et l'essai gratuit ne demande pas de carte.",
        metaDescription:
          "Plans de cours, présences, carnet de notes et bulletins, correction proposée par l'IA que vous validez et liens pour les familles, au même endroit.",
        metaTitle: 'TeacherHubPro pour les enseignants en classe',
        title: 'Enseignants en classe',
        description: 'Plans, présences, notes et familles pour les enseignants en classe.',
        intro:
          "Bouclez votre planification et vos tâches administratives, et consacrez votre énergie à l'enseignement.",
        n1Title: 'Planifiez plus vite',
        n1Text:
          "Plans hebdomadaires, diapositives et fiches d'exercices rédigés par l'IA, prêts à être ajustés.",
        n2Title: "Notez avec moins d'effort",
        n2Text:
          "Des évaluations en ligne accessibles par lien, une correction automatique des questions fermées et des suggestions de l'IA pour les questions ouvertes.",
        n3Title: 'Tenez les familles informées',
        n3Text:
          'Des liens privés pour les familles affichent les notes confirmées et les présences.',
      },
      homeschool: {
        faq1Q: 'Puis-je tenir les dossiers de mon école à la maison ?',
        faq1A:
          'Oui. Les présences, les notes et les bulletins en PDF restent au même endroit, prêts à imprimer ou à partager.',
        faq2Q: "Mes enfants ont-ils besoin d'un compte ?",
        faq2A:
          'Non. Ils ouvrent les cours, les leçons, les jeux et les parcours depuis un lien privé que vous pouvez révoquer.',
        faq3Q: 'Puis-je enseigner plusieurs niveaux ?',
        faq3A:
          "Oui. Créez une classe par enfant ou par matière, et demandez à l'IA des plans et du matériel pour chaque niveau.",
        faq4Q: "Qu'est-ce qu'un parcours d'apprentissage ?",
        faq4A:
          "Une série de courtes leçons avec des vérifications, préparées par l'IA et relues par vous avant que votre enfant commence.",
        metaDescription:
          'Le système d’exploitation éducatif intelligent pour l’école à la maison : cours illustrés, plans, présences, notes et progrès, tout est connecté.',
        metaTitle: "TeacherHubPro pour l'école à la maison",
        title: "Familles qui font l'école à la maison",
        description:
          'Plans, cours illustrés, dossiers et suivi des progrès pour les familles qui font l’école à la maison.',
        intro:
          'Le système d’exploitation éducatif intelligent pour l’école à la maison : cours, plans, dossiers et progrès, tout est connecté.',
        n1Title: 'Un plan pour chaque semaine',
        n1Text:
          'Des plans hebdomadaires pour chaque matière et chaque niveau, avec les normes de votre choix.',
        n2Title: 'Des dossiers que vous pouvez présenter',
        n2Text: 'Présences, notes et bulletins réunis au même endroit.',
        n3Title: 'Apprendre à leur rythme',
        n3Text:
          "Des parcours d'apprentissage et des jeux rédigés par l'IA, que vos enfants ouvrent depuis un lien privé.",
      },
      tutors: {
        faq1Q: "Puis-je préparer du matériel pour n'importe quelle matière ?",
        faq1A:
          "Oui. Demandez des fiches, des quiz ou des diapositives par sujet, matière et niveau, dans la langue d'apprentissage de votre élève.",
        faq2Q: "Comment les élèves s'entraînent-ils entre les séances ?",
        faq2A:
          "Envoyez un lien privé vers un test, un jeu ou un parcours. Les élèves n'ont pas besoin de compte, et vous voyez leurs résultats.",
        faq3Q: 'Comment les parents voient-ils les progrès ?',
        faq3A:
          'Partagez un lien familial en lecture seule qui montre uniquement les résultats que vous avez validés.',
        faq4Q: 'Quelle formule pour un tuteur ?',
        faq4A:
          'La formule Individuelle couvre un tuteur avec toutes les fonctionnalités, mensuelle ou annuelle, après un essai gratuit sans carte.',
        metaDescription:
          "Créez des fiches, des quiz et des jeux avec l'IA, partagez des exercices avec vos élèves par un lien, sans compte, et suivez les progrès de chacun.",
        metaTitle: 'Supports et exercices pour les tuteurs',
        title: 'Tuteurs',
        description: 'Supports, entraînement et suivi des progrès pour les tuteurs.',
        intro: 'Préparez vos séances rapidement et montrez clairement les progrès.',
        n1Title: 'Des supports à la demande',
        n1Text: "Fiches d'exercices, quiz et diapositives pour n'importe quel thème et niveau.",
        n2Title: "S'entraîner entre les séances",
        n2Text:
          "Attribuez des évaluations, des jeux et des parcours d'apprentissage via des liens ; aucun compte élève n'est nécessaire.",
        n3Title: 'Des progrès visibles pour les parents',
        n3Text: 'Partagez un lien famille en lecture seule avec les résultats confirmés.',
      },
      schools: {
        faq1Q: 'Comment ajouter enseignants et élèves ?',
        faq1A:
          'Importez-les depuis des fichiers CSV, vérifiés ligne par ligne avant toute création, ou laissez les enseignants importer leurs listes depuis Google Classroom.',
        faq2Q: 'Qui peut voir les données des élèves ?',
        faq2A:
          "Les données de chaque école restent dans cette école. Les enseignants voient leurs propres classes, et les administrateurs de l'école gèrent les utilisateurs et les rôles.",
        faq3Q: 'Et si un enseignant part ?',
        faq3A:
          'Les administrateurs peuvent confier les classes de cet enseignant à un autre enseignant de la même école, sans tout reconfigurer.',
        faq4Q: "Que fait l'IA des données des élèves ?",
        faq4A:
          'Elle ne fait que des brouillons et ne reçoit que les champs nécessaires à la tâche. Les consignes et les travaux des élèves ne sont pas enregistrés dans les journaux, et les enseignants approuvent chaque brouillon.',
        metaDescription:
          'Un système d’exploitation éducatif intelligent pour toute l’école : administration, import en masse, progrès des classes et export des données.',
        metaTitle: 'TeacherHubPro pour les écoles et districts',
        title: 'Écoles',
        description:
          'Un seul système connecté pour tous les enseignants, avec des pages d’administration et les progrès de toute l’école.',
        intro:
          'Un système d’exploitation éducatif intelligent pour toute l’école, où les données des élèves restent chez vous.',
        n1Title: "Pages d'administration",
        n1Text:
          "Les administrateurs d'école voient leurs utilisateurs, modifient les rôles et transfèrent des classes d'un enseignant à un autre.",
        n2Title: 'Import en masse',
        n2Text: "Importez des enseignants et des listes d'élèves depuis des tableurs.",
        n3Title: 'Formule École',
        n3Text: 'Un tarif par enseignant facturé annuellement, à partir de 10 enseignants.',
      },
    },
    pricingPage: {
      faq4Q: 'Toutes les formules incluent-elles toutes les fonctionnalités ?',
      faq4A:
        "Oui. Les formules Individuelle, École et District incluent les mêmes fonctionnalités. Elles diffèrent seulement par le nombre d'enseignants couverts et la facturation.",
      faq5Q: 'Les élèves ou les familles paient-ils quelque chose ?',
      faq5A:
        'Non. Les élèves et les familles utilisent des liens privés, pas des comptes, et ne paient jamais rien.',
      faq6Q: "Notre école peut-elle essayer d'abord ?",
      faq6A:
        "Oui. Chaque enseignant peut commencer un essai gratuit sans carte ou ouvrir l'école d'exemple pendant 24 heures. Écrivez-nous pour une démo pour votre équipe.",
      metaTitle: 'Tarifs pour enseignants et écoles | TeacherHubPro',
      metaDescription:
        'Formules Individuelle, École et District, avec un essai gratuit de 7 jours et sans carte de paiement.',
      title: 'Tarifs',
      intro:
        'Chaque formule inclut toutes les fonctionnalités. Commencez par un essai gratuit de {days} jours ; aucune carte de paiement requise.',
      minimum: 'À partir de {count} enseignants',
      start: "Commencer l'essai gratuit",
      contactSales: 'Nous contacter',
      faqTitle: 'Questions sur les tarifs',
      faq1Q: "Que se passe-t-il à la fin de l'essai ?",
      faq1A:
        "Vous conservez vos données. Pour continuer à utiliser l'application, choisissez une formule sur la page Formules et facturation.",
      faq2Q: 'Comment fonctionnent les formules École et District ?',
      faq2A:
        'Vous payez par enseignant, avec une facturation annuelle : École à partir de 10 enseignants, District à partir de 100.',
      faq3Q: 'Comment payer ?',
      faq3A:
        'Les paiements sont gérés par Stripe. TeacherHubPro ne voit ni ne stocke jamais les numéros de carte.',
    },
    integrationsPage: {
      metaTitle: 'Intégrations Google, Canva et Microsoft | TeacherHubPro',
      metaDescription:
        'Connexion avec Google, Google Classroom, Forms, Drive et Slides, Canva, Microsoft OneDrive, Stripe et e-mail.',
      title: 'Intégrations',
      intro:
        "Les services avec lesquels TeacherHubPro fonctionne aujourd'hui, via leurs API officielles.",
    },
    enterprisePage: {
      faqTitle: 'Questions fréquentes',
      faq1Q: 'Comment fonctionne la facturation pour une école ?',
      faq1A:
        "Vous payez par enseignant, facturé à l'année : École à partir de 10 enseignants, District à partir de 100. Les paiements passent par Stripe, et TeacherHubPro ne voit jamais les numéros de carte.",
      faq2Q: 'Où sont stockées nos données ?',
      faq2A:
        'Dans une seule base de données en Virginie, aux États-Unis, gérée par notre hébergeur, Render. Les liens des élèves et des familles sont stockés uniquement sous forme de hachages, et les jetons Google sont chiffrés.',
      faq3Q: 'Signez-vous notre accord de confidentialité des données ?',
      faq3A:
        "Oui. Nous pouvons signer le National Data Privacy Agreement (NDPA) du Student Data Privacy Consortium, ou examiner l'accord propre à votre district.",
      faq4Q: 'Pouvons-nous télécharger ou supprimer les données de notre école ?',
      faq4A:
        "Oui. Les administrateurs peuvent télécharger toutes les données de l'école sous forme de tableurs dans un ZIP, ou tout supprimer après un délai de 30 jours qui peut être annulé.",
      metaTitle: 'Écoles et districts | TeacherHubPro',
      metaDescription:
        'Le système d’exploitation éducatif intelligent pour les écoles et les districts : administration, import en masse, progrès des classes et formules.',
      title: 'Pour les écoles et les districts',
      intro:
        'Tous les enseignants connectés, les progrès de chaque classe et les données des élèves conservées dans votre école.',
      p1Title: "Pages d'administration",
      p1Text:
        'Voyez tous les utilisateurs de votre école, modifiez les rôles, envoyez des liens de mot de passe et transférez des classes.',
      p2Title: 'Import en masse',
      p2Text:
        "Enseignants et listes d'élèves à partir de fichiers CSV, vérifiés ligne par ligne avant que quoi que ce soit ne soit créé.",
      p3Title: 'Confidentialité dès la conception',
      p3Text:
        'Des données limitées à chaque école, des liens élèves et familles hachés, des jetons Google chiffrés, et une IA qui ne fait que proposer des brouillons.',
      p4Title: 'Formules par enseignant',
      p4Text:
        'École à partir de 10 enseignants et District à partir de 100, avec facturation annuelle.',
      cta: 'Parlez-nous de votre école',
    },
    contactPage: {
      pilotMessage:
        'Nous aimerions essayer TeacherHubPro dans notre école. Pouvez-vous nous parler d’un projet pilote ?',
      metaTitle: 'Contact : questions, démos et aide | TeacherHubPro',
      metaDescription:
        "Des questions, une démonstration pour votre école ou besoin d'aide : écrivez à l'équipe TeacherHubPro.",
      title: 'Nous contacter',
      intro:
        "Des questions, une démonstration pour votre école ou besoin d'aide avec votre compte : nous lisons chaque message.",
      name: 'Votre nom',
      email: 'E-mail',
      organization: 'École ou organisation (facultatif)',
      role: 'Je suis',
      phone: 'Téléphone (facultatif)',
      interest: 'Je suis intéressé(e) par',
      message: 'Message',
      consent:
        'Nous utilisons ces informations uniquement pour vous répondre. Nous ne les vendons jamais.',
      send: 'Envoyer',
      sent: 'Merci. Nous vous répondrons bientôt.',
    },
    roles: {
      teacher: 'Enseignant(e)',
      homeschool: "Parent faisant l'école à la maison",
      tutor: 'Tuteur ou tutrice',
      school_admin: "Administrateur(trice) d'école",
      principal: "Directeur(trice) d'école",
      district: 'Responsable de district',
      parent: 'Parent',
      other: 'Autre',
    },
    interests: {
      features: 'Les fonctionnalités',
      pricing: 'Les tarifs',
      demo: 'Une démonstration',
      school: 'Une formule pour mon école',
      enterprise: 'Une formule pour un district',
      support: "De l'aide avec mon compte",
      other: 'Autre chose',
    },
    helpPage: {
      metaTitle: "Centre d'aide et questions fréquentes | TeacherHubPro",
      metaDescription:
        'Prenez en main TeacherHubPro et trouvez des réponses aux questions fréquentes.',
      title: 'Aide',
      intro: 'Commencez ici, ou écrivez-nous depuis la page de contact.',
      startTitle: 'Premiers pas',
      step1: 'Inscrivez-vous avec votre e-mail ou votre compte Google.',
      step2:
        "Créez une classe et importez votre liste d'élèves depuis un fichier CSV ou Google Classroom.",
      step3: 'Définissez les catégories de notes et faites votre premier appel.',
      step4:
        "Demandez à l'IA un plan hebdomadaire, ou à l'Agent de préparation une semaine complète.",
      videosTitle: 'Tutoriels vidéo',
      videosIntro:
        'De courtes vidéos commentées et sous-titrées, une pour chaque partie de TeacherHubPro. Dans l’application, cherchez « Voir comment » en haut de chaque page.',
      faqTitle: 'Questions fréquentes',
      faq1Q: 'Comment les élèves reçoivent-ils leur travail ?',
      faq1A:
        'Depuis un devoir, vous créez des liens privés pour chaque élève ; les élèves les ouvrent sans compte.',
      faq2Q: 'Comment les familles voient-elles les progrès ?',
      faq2A:
        "Envoyez à chaque famille un lien privé vers le portail, en lecture seule ; il n'affiche que les notes que vous avez confirmées.",
      faq3Q: "J'ai oublié mon mot de passe.",
      faq3A:
        'Utilisez « Mot de passe oublié ? » sur la page de connexion ; nous vous envoyons par e-mail un lien à usage unique.',
      faq4Q: 'Comment connecter Google Classroom ?',
      faq4A:
        'Ouvrez Outils connectés, choisissez Connecter Google Classroom, puis sélectionnez votre compte enseignant.',
    },
    chat: {
      open: 'Discuter avec Ed',
      close: 'Fermer le chat',
      title: "Ed, l'assistant IA de TeacherHubPro",
      intro:
        'Bonjour ! Je suis Ed, un assistant IA. Je peux répondre à vos questions sur les fonctionnalités et les tarifs de TeacherHubPro.',
      rolePrompt: "Qu'est-ce qui vous décrit le mieux ?",
      interestPrompt: 'Sur quoi souhaitez-vous en savoir plus ?',
      placeholder: 'Tapez votre question',
      send: 'Envoyer',
      you: 'Vous',
      ed: 'Ed',
      thinking: "Ed est en train d'écrire…",
      failed:
        "Désolé, je n'ai pas pu répondre à cette question. Réessayez, ou utilisez la page de contact.",
      limit:
        "Ce chat a atteint sa limite. Veuillez utiliser la page de contact pour joindre l'équipe.",
      leadPrompt: "Vous souhaitez que l'équipe vous recontacte ? Laissez vos coordonnées.",
      leadOpen: 'Laisser mes coordonnées',
      leadSent: "Merci ! L'équipe vous contactera.",
      aiNote:
        "Les réponses proviennent d'une IA et peuvent être erronées ; les prix de la page Tarifs font référence.",
    },
    leads: {
      title: 'Prospects',
      intro:
        'Les personnes qui ont laissé leurs coordonnées dans le chat du site ou le formulaire de contact, et les enseignants qui ont créé un compte.',
      score_high: 'Élevée',
      score_medium: 'Moyenne',
      score_low: 'Faible',
      source_chat: 'Chat',
      source_contact: 'Formulaire de contact',
      source_signup: 'Inscription',
      channel_google: 'Recherche Google',
      channel_bing: 'Recherche Bing',
      channel_other_search: 'Un autre moteur de recherche',
      channel_ai_chat: 'Un chat IA (ChatGPT, Gemini…)',
      channel_linkedin: 'LinkedIn',
      channel_youtube: 'YouTube',
      channel_facebook: 'Facebook',
      channel_instagram: 'Instagram',
      channel_x: 'X (Twitter)',
      channel_email: 'Un e-mail',
      channel_other_site: 'Un autre site web',
      channel_campaign: 'Un lien étiqueté',
      channel_direct: 'Adresse saisie ou favori',
      foundVia: 'Nous a trouvés par : {channel}',
      foundUnknown: 'Comment il nous a trouvés : inconnu',
      arrivalCampaign: 'campagne « {name} »',
      arrivalPage: 'première page {page}',
      status_new: 'Nouveau',
      status_contacted: 'Contacté',
      status_closed: 'Clôturé',
      search: 'Rechercher par nom, e-mail ou organisation',
      score: 'Priorité',
      source: 'Source',
      status: 'Statut',
      all: 'Tous',
      filter: 'Filtrer',
      empty: 'Aucun prospect pour le moment.',
      received: 'Reçu',
      saveStatus: 'Enregistrer le statut',
      statusFor: 'Statut de {name}',
    },
  },
  legal: {
    updated: 'Dernière mise à jour : {date}',
    contact: 'Des questions sur cette page ? Écrivez-nous depuis la page de contact.',
    privacy: {
      metaDescription:
        'Quelles données TeacherHubPro conserve, pourquoi, et comment les informations des enseignants, des élèves et des familles sont protégées et supprimées.',
      metaTitle: 'Politique de confidentialité et protection des données',
      title: 'Politique de confidentialité',
      description:
        'Quelles données TeacherHubPro conserve, pourquoi, et comment elles sont protégées.',
      s1Title: 'Qui est concerné',
      s1Text:
        "Cette politique concerne les enseignants, le personnel des écoles et les parents faisant l'école à la maison qui utilisent TeacherHubPro, ainsi que les informations sur les élèves et les familles qu'ils saisissent. Les élèves et les familles ne créent pas de compte ; ils utilisent des liens privés qu'un enseignant leur donne.",
      s2Title: 'Ce que nous conservons',
      s2Text:
        "Les informations de compte (nom, e-mail, école, langue), ce que créent les enseignants (classes, plans, devoirs, notes, présences, remarques) et ce que les élèves soumettent via leurs liens. Les dossiers des élèves ne contiennent que ce dont une fonctionnalité a besoin : les noms, un numéro d'élève facultatif, un e-mail de parent facultatif, des aménagements facultatifs et, de façon facultative, la langue que lit la famille. Une école peut aussi envoyer ses propres guides de programme : des documents de l’école, pas des données d’élèves. Leur texte est conservé jusqu’à ce que l’école les retire (le fichier envoyé est supprimé une fois son texte lu) et n’est envoyé au fournisseur d’IA qu’avec les demandes qui l’utilisent.",
      s3Title: 'Comment nous les utilisons',
      s3Text:
        "Uniquement pour faire fonctionner le service pour l'école ou l'enseignant qui les a saisies. Nous ne vendons pas de données personnelles et n'utilisons pas les données des élèves à des fins publicitaires.",
      s4Title: 'Avec qui nous les partageons',
      s4Text:
        "Les prestataires qui font fonctionner l'application : notre hébergeur et fournisseur de base de données, Stripe pour les paiements, un fournisseur d'e-mail pour les messages, Anthropic (Claude) pour les brouillons de l'IA, OpenAI pour l'audio de lecture à voix haute, Google lorsqu'un enseignant connecte Google Classroom, Canva lorsqu'un enseignant connecte Canva (uniquement la présentation ou la fiche qu'il y ouvre, jamais de données d'élèves), et Microsoft lorsqu'un enseignant connecte Microsoft (uniquement les fichiers qu'il enregistre dans OneDrive, jamais de données d'élèves). Chacun ne reçoit que ce dont sa tâche a besoin.",
      s5Title: 'Où sont conservées les données',
      s5Text:
        'Toutes les données, y compris les fichiers envoyés, sont conservées dans une base de données en Virginie, aux États-Unis, gérée par notre hébergeur, Render.',
      s6Title: 'Comment elles sont protégées',
      s6Text:
        "Les mots de passe sont stockés sous forme de hachages à sens unique. Les liens de session, d'élève, de famille et de mot de passe sont aléatoires et stockés uniquement sous forme de hachages. Les jetons Google Classroom, Canva et Microsoft sont chiffrés. Chaque donnée appartient à une seule école et n'est accessible qu'aux utilisateurs de cette école. Le lien de calendrier d'un enseignant est lui aussi aléatoire et stocké uniquement sous forme de hachage : il ne montre que les titres des plans et des devoirs avec leurs dates, jamais d'informations sur les élèves, et l'enseignant peut le remplacer ou le désactiver dans les Paramètres. Les connexions utilisent TLS 1.3 avec un échange de clés post-quantique (ML-KEM), et les jetons enregistrés sont chiffrés en AES-256, deux protections conçues pour résister aux futurs ordinateurs quantiques.",
      s7Title: 'Conservation et suppression des données',
      s7Text:
        'Les données sont conservées tant que le compte est actif. Les PDF envoyés sont supprimés dès qu’ils ont été lus. Les conversations du site sont supprimées après 30 jours. Pour demander une copie ou la suppression de vos données, écrivez à privacy@teacherhubpro.com. Les administrateurs de l’école et le titulaire du compte peuvent aussi le faire eux-mêmes dans Paramètres : « Télécharger toutes les données de l’école » fournit un ZIP de tableurs, et « Supprimer toutes les données de l’école » efface tout après un délai de 30 jours qui peut être annulé. À la fin du contrat d’une école, nous lui rendons ses données sous forme de fichiers sur demande, puis nous les supprimons du service et le confirmons par écrit.',
      s8Title: 'En cas de problème',
      s8Text:
        'Si une faille de sécurité touche les données de votre école, nous vous prévenons dans les 72 heures suivant sa découverte : ce qui s’est passé, quelles données sont concernées et ce que nous faisons.',
      s9Title: 'Pour les écoles et les districts',
      s9Text:
        'Les écoles et les districts peuvent signer avec nous le National Data Privacy Agreement (NDPA) du Student Data Privacy Consortium, l’accord standard que de nombreux districts américains utilisent déjà. Si votre district a son propre accord, envoyez-le-nous et nous l’examinerons. Écrivez à privacy@teacherhubpro.com pour commencer.',
      s10Title: 'Données utilisateur Google',
      s10Text:
        'L’utilisation et le transfert par TeacherHubPro des informations reçues des API Google respectent la Google API Services User Data Policy (règlement sur les données utilisateur des services d’API Google), y compris les exigences d’utilisation limitée (Limited Use). Nous utilisons les données Google (votre nom et votre e-mail pour la connexion Google, vos cours et listes Google Classroom, et les fichiers Google Drive et Google Forms que l’app crée pour vous) uniquement pour fournir les fonctions que vous demandez, et nous ne les vendons jamais ni ne les utilisons pour la publicité. Nous n’utilisons pas les données utilisateur Google pour développer, améliorer ou entraîner des modèles généraux d’IA ou d’apprentissage automatique.',
      s11Title: 'Contact',
      s11Text:
        'Questions de confidentialité, accords et demandes de données : privacy@teacherhubpro.com.',
    },
    terms: {
      metaDescription:
        "Les conditions d'utilisation de TeacherHubPro : le service, votre compte, les brouillons d'IA, les formules et paiements, votre contenu et les changements.",
      metaTitle: "Conditions d'utilisation pour enseignants et écoles",
      title: "Conditions d'utilisation",
      description: "Les conditions d'utilisation de TeacherHubPro.",
      s1Title: 'Le service',
      s1Text:
        "TeacherHubPro est une application web pour l'enseignement : planification, classes, présences, notes, devoirs, outils de rédaction par IA et portails des familles.",
      s2Title: 'Votre compte',
      s2Text:
        "Les comptes sont réservés aux adultes : enseignants, personnel scolaire, tuteurs et parents. Les élèves n'ont pas de compte ; ils utilisent les liens privés que leur enseignant leur transmet. Protégez votre mot de passe, utilisez l'application pour enseigner et apprendre, et respectez les règles d'utilisation acceptable. Vous êtes responsable du contenu que vous créez et des informations sur les élèves que vous saisissez, ainsi que de disposer du droit de les saisir.",
      s3Title: "Brouillons de l'IA",
      s3Text:
        "Les fonctionnalités d'IA produisent des brouillons qui peuvent contenir des erreurs. Vous les relisez et les approuvez avant de les utiliser ; les notes et les rapports ne comptent qu'une fois que vous les avez confirmés.",
      s4Title: 'Formules et paiement',
      s4Text:
        "Les nouveaux comptes bénéficient d'un essai gratuit de 7 jours. Les formules payantes se renouvellent jusqu'à leur résiliation ; les prix figurent sur la page Tarifs. Les paiements sont traités par Stripe.",
      s5Title: 'Votre contenu',
      s5Text:
        'Vous conservez les droits sur ce que vous créez. Vous nous autorisez à le stocker et à le traiter uniquement pour vous fournir le service.',
      s6Title: 'Modifications',
      s6Text:
        'Nous pouvons mettre à jour ces conditions ; la date de la dernière version sera indiquée sur cette page.',
    },
    cookies: {
      metaDescription:
        'Les cookies de TeacherHubPro et pourquoi : ceux dont l’app a besoin, un qui retient comment vous avez trouvé le site, et le chat.',
      metaTitle: 'Cookies : ce que TeacherHubPro utilise et pourquoi',
      title: 'Cookies',
      description: 'Les cookies utilisés par TeacherHubPro.',
      s1Title: 'Aucun cookie publicitaire',
      s1Text:
        'TeacherHubPro utilise quelques cookies pour fonctionner, et un qui retient comment vous avez trouvé le site la première fois. Nous n’utilisons aucun cookie publicitaire, et rien ne vous suit sur d’autres sites.',
      s2Title: 'Les cookies',
      s2Text:
        "thp_session vous garde connecté (30 jours). thp_oauth_state protège la connexion avec Google et la connexion à Classroom pendant qu'elles ont lieu. thp_tz mémorise votre fuseau horaire pour que « aujourd'hui » corresponde à votre journée. thp_tour_seen mémorise que vous avez fermé la visite de bienvenue. thp_arrival retient comment vous avez trouvé le site la première fois, par exemple une recherche Google ou une publication LinkedIn, sans rien sur vous (90 jours) ; si vous nous écrivez ou créez un compte, il est gardé avec votre message ou votre compte. Il n’est pas placé quand votre navigateur envoie Global Privacy Control.",
      s3Title: 'Le chat du site',
      s3Text:
        "Le chat du site conserve sa clé de conversation uniquement dans l'onglet de votre navigateur, et elle prend fin lorsque vous fermez l'onglet.",
    },
    accessibility: {
      metaDescription:
        'Comment TeacherHubPro respecte les normes d’accessibilité, et ce qui reste à faire.',
      metaTitle: "Déclaration d'accessibilité de TeacherHubPro",
      title: 'Accessibilité',
      description:
        'Comment TeacherHubPro respecte les normes d’accessibilité, et ce qui reste à faire.',
      s1Title: 'Notre norme',
      s1Text:
        'TeacherHubPro est conçu pour respecter les WCAG 2.2 niveau AA, la version la plus récente de la norme demandée aux écoles américaines. Notre rapport d’accessibilité (VPAT), qui reprend chaque exigence, est public : le lien se trouve ci-dessous.',
      s2Title: 'Comment nous vérifions',
      s2Text:
        'Chaque page qu’un enseignant, un élève ou une famille peut ouvrir est testée automatiquement pour les critères WCAG 2.2 A et AA à chaque modification, en anglais et en espagnol, sur un écran de la taille d’un téléphone. Les tests vérifient aussi que le texte peut être espacé sans être coupé, qu’un bouton qui a le focus n’est jamais caché derrière un autre, et que les tâches principales se font au clavier seul.',
      s3Title: 'Ce qui aide',
      s3Text:
        'Formulaires étiquetés, titres et zones repères ; texte bien contrasté à l’écran et impressions noir sur blanc ; un bouton Mettre les animations en pause sur la page d’accueil, et moins d’animations quand votre appareil le demande ; les contenus de l’IA dans une autre langue, signalés pour que les lecteurs d’écran les lisent avec la bonne voix ; toute l’interface en sept langues ; et un bouton Écouter qui lit à voix haute les leçons, les présentations et les questions des devoirs.',
      s4Title: 'Pas encore fait',
      s4Text:
        'Le PDF téléchargeable des bulletins n’est pas balisé pour les lecteurs d’écran ; la page d’impression des bulletins l’est, lorsque vous l’enregistrez en PDF depuis le navigateur. Nous n’avons pas encore fait de tests avec des personnes qui utilisent un lecteur d’écran. Les pages gérées par d’autres, comme le paiement Stripe et la connexion Google, suivent leur propre accessibilité.',
      s5Title: 'Dites-le-nous',
      s5Text:
        'Si quelque chose est difficile à utiliser, écrivez-nous depuis la page de contact en indiquant la page et ce qui s’est passé.',
      reportLink: 'Lire notre rapport d’accessibilité complet (VPAT)',
      reportShort: 'Rapport d’accessibilité (VPAT)',
      reportMetaTitle: 'Rapport de conformité d’accessibilité (VPAT) de TeacherHubPro',
      reportMetaDescription:
        'Le rapport d’accessibilité de TeacherHubPro, fondé sur le modèle VPAT 2.5 : chaque exigence WCAG 2.2 A et AA et la façon dont l’application la respecte.',
      reportIntro:
        'Ce rapport est en anglais, la langue dans laquelle les écoles le demandent. Vous pouvez l’imprimer ou le partager.',
    },
    acceptableUse: {
      metaDescription:
        "Ce pour quoi TeacherHubPro peut être utilisé : l'enseignement, ce qui est interdit, et ce qui se passe si les règles ne sont pas respectées.",
      metaTitle: "Politique d'utilisation acceptable",
      title: 'Utilisation acceptable',
      description: 'Ce pour quoi TeacherHubPro peut et ne peut pas être utilisé.',
      s1Title: 'Utilisez-le pour enseigner',
      s1Text:
        'Utilisez TeacherHubPro pour planifier, enseigner, évaluer et communiquer avec les familles.',
      s2Title: 'À ne pas faire',
      s2Text:
        "Ne saisissez pas d'informations sur des élèves que vous n'êtes pas autorisé à partager, ne tentez pas d'accéder aux données d'une autre école, ne partagez pas publiquement les liens privés des élèves ou des familles, ne surchargez pas et n'attaquez pas le service, n'utilisez pas les outils d'IA pour créer des contenus nuisibles, illégaux ou sans rapport, et ne l'utilisez pas en tant qu'élève pour faire vos propres devoirs.",
      s3Title: 'En cas de non-respect des règles',
      s3Text:
        'Nous pouvons suspendre un accès qui met en danger des élèves, des écoles ou le service.',
    },
    ferpa: {
      metaDescription:
        'Comment TeacherHubPro traite les dossiers scolaires selon FERPA : qui peut y accéder, et pourquoi ils ne servent jamais à autre chose.',
      metaTitle: 'FERPA et dossiers scolaires des élèves',
      title: 'FERPA',
      description: 'Comment TeacherHubPro traite les dossiers scolaires.',
      s1Title: 'Dossiers scolaires',
      s1Text:
        "Les notes, les présences, les devoirs et les remarques que saisissent les enseignants sont des dossiers scolaires. Nous les traitons uniquement pour fournir le service à l'école ou à l'enseignant, selon leurs instructions.",
      s2Title: 'Accès',
      s2Text:
        "Les dossiers ne sont accessibles qu'aux utilisateurs de l'école à laquelle ils appartiennent. Les familles voient les notes confirmées et les présences de leur propre enfant via un lien privé.",
      s3Title: 'Aucune autre utilisation',
      s3Text:
        'Nous ne vendons pas les dossiers scolaires et ne les utilisons pas à des fins publicitaires.',
    },
    coppa: {
      metaDescription:
        'Comment TeacherHubPro protège les informations des enfants selon la COPPA : pas de comptes élèves, seulement les données utiles, et les droits des parents.',
      metaTitle: 'Confidentialité des enfants (COPPA)',
      title: 'Confidentialité des enfants (COPPA)',
      description: 'Comment TeacherHubPro protège les informations des enfants.',
      s1Title: 'Aucun compte élève',
      s1Text:
        "Les élèves ne s'inscrivent pas et ne nous fournissent pas directement d'informations personnelles. Les enseignants, les écoles et les parents saisissent les informations dont une fonctionnalité a besoin, et les élèves utilisent des liens privés.",
      s2Title: 'Uniquement le nécessaire',
      s2Text:
        "Nous ne collectons que ce dont une fonctionnalité a besoin, n'envoyons à l'IA que ce dont une tâche a besoin, et n'utilisons jamais les informations des enfants à des fins publicitaires.",
      s3Title: 'Parents',
      s3Text:
        "Les parents peuvent demander à l'enseignant ou à l'école de leur enfant de consulter ou de supprimer les informations de leur enfant, ou nous écrire depuis la page de contact.",
    },
    aiGovernance: {
      metaDescription:
        "Les règles de l'IA de TeacherHubPro : uniquement des brouillons, le moins de données possible, aucun fait inventé, transparence sur l'IA et ses fournisseurs.",
      metaTitle: "Gouvernance de l'IA et usage responsable",
      title: "Gouvernance de l'IA",
      description: "Les règles que suivent les fonctionnalités d'IA de TeacherHubPro.",
      s1Title: 'Uniquement des brouillons',
      s1Text:
        "Les notes de l'IA, les analyses sur les élèves, les plans, les lots de préparation et les e-mails aux parents sont des brouillons jusqu'à ce qu'un enseignant les approuve. Les bulletins, le total du carnet de notes et les portails des familles n'affichent que les notes confirmées par l'enseignant.",
      s2Title: 'Le minimum de données',
      s2Text:
        "Chaque tâche d'IA ne reçoit que les champs dont elle a besoin. Les analyses sur les élèves reçoivent des chiffres et des titres de devoirs, pas de noms. Les prompts, les travaux des élèves et les données personnelles ne sont pas enregistrés dans les journaux.",
      s3Title: 'Aucun fait inventé',
      s3Text:
        "L'IA a pour consigne de ne pas inventer de notes, de présences, de codes de normes, de prix ni de fonctionnalités, et ses réponses sont vérifiées : par exemple, les codes de normes doivent exister et le chat du site ne peut indiquer que des prix réels.",
      s4Title: "Transparence sur l'IA",
      s4Text: "Le chat du site est un assistant IA et le dit lorsqu'on le lui demande.",
      s5Title: 'Fournisseurs',
      s5Text:
        "Les brouillons de l'IA sont réalisés avec Claude d'Anthropic ; l'audio de lecture à voix haute avec OpenAI. Selon leurs conditions pour les entreprises, aucune des deux ne s’en sert pour entraîner ses modèles et toutes deux le suppriment sous 30 jours, sauf si elles doivent le garder plus longtemps pour enquêter sur un abus ou parce que la loi l’exige.",
    },
    trust: {
      metaDescription:
        "Comment TeacherHubPro protège écoles, enseignants, élèves et familles : données des mineurs, écoles séparées, mots de passe, limites de l'IA et accords.",
      metaTitle: 'Centre de confiance : sécurité et vie privée',
      title: 'Centre de confiance',
      description:
        'Comment TeacherHubPro protège les écoles, les enseignants, les élèves et les familles.',
      s1Title: 'Conçu pour les données de mineurs',
      s1Text:
        'Les élèves et les familles utilisent des liens privés au lieu de comptes. Les liens sont aléatoires, stockés uniquement sous forme de hachages, révocables, et expirent.',
      s2Title: 'Cloisonnement par école',
      s2Text:
        "Chaque donnée appartient à une seule école, et chaque action vérifie l'école et le rôle de l'utilisateur.",
      s3Title: 'Secrets et mots de passe',
      s3Text:
        'Les mots de passe sont hachés ; les jetons Google sont chiffrés ; les secrets ne sont jamais enregistrés dans les journaux ; le code est analysé à chaque modification pour détecter les fuites de secrets. Les connexions utilisent TLS 1.3 avec un échange de clés post-quantique (ML-KEM), et les jetons enregistrés sont chiffrés en AES-256, deux protections conçues pour résister aux futurs ordinateurs quantiques.',
      s4Title: 'Une IA encadrée',
      s4Text:
        "L'IA ne fait que proposer des brouillons, ne reçoit que ce dont une tâche a besoin, et est contrôlée pour éviter les faits inventés. Consultez la page sur la gouvernance de l'IA.",
      s5Title: 'Accords',
      s5Text:
        'Besoin d’un accord de confidentialité des données des élèves ou d’une réponse à une question de sécurité pour votre école ? Consultez la politique de confidentialité, ou écrivez à privacy@teacherhubpro.com.',
      whitePaperLink:
        'Livre blanc : comment TeacherHubPro protège les données des élèves et utilise l’IA en toute sécurité (PDF, en anglais)',
    },
  },
};
