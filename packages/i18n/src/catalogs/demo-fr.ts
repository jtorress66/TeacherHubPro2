import type { DemoMessages } from './marketing-types.ts';

// The product tour on /demo, in French.
export const demoFr: DemoMessages = {
  demo: {
    metaTitle: 'Démo TeacherHubPro : chaque fonction, étape par étape',
    metaDescription:
      'Visite guidée de TeacherHubPro avec de vrais écrans : plans de cours, présences, correction avec l’IA, jeux en direct, portail des familles et plus.',
    title: 'Découvrez TeacherHubPro, étape par étape',
    intro:
      'Une visite guidée de toute l’application en {steps} étapes, avec de vrais écrans. Tous les élèves que vous voyez sont fictifs.',
    contents: 'Chapitres',
    chapterNumber: 'Chapitre {n}',
    enlarge: 'Ouvrir la capture d’écran en taille réelle : {title}',
    youtube: 'Plus de vidéos sur notre chaîne YouTube',
    player: {
      label: 'Vidéo : {title}',
      fallback: 'Ce navigateur ne peut pas lire la vidéo.',
      playVideo: 'Lire la vidéo',
      play: 'Lire',
      pause: 'Pause',
      mute: 'Couper le son',
      unmute: 'Activer le son',
      captionsOn: 'Activer les sous-titres',
      captionsOff: 'Désactiver les sous-titres',
      speed: 'Vitesse : {rate}×',
      pictureInPicture: 'Image dans l’image',
      fullscreen: 'Plein écran',
      exitFullscreen: 'Quitter le plein écran',
      position: 'Position dans la vidéo',
      keys: 'Touches : Espace lit ou met en pause, les flèches sautent de 5 secondes, M coupe le son, C sous-titres, F plein écran.',
      chipLanguages: '{count} langues',
      chipCaptions: 'Sous-titres',
      chipRealScreens: 'Vrais écrans de l’app',
    },
    madeUp:
      'Les noms, classes et notes de ces captures d’écran sont fictifs. Les brouillons IA ont été rédigés par l’IA de l’application et sont montrés tels quels.',
    video: {
      introTitle: 'TeacherHubPro en deux minutes',
      outroTitle: 'Essayez-le gratuitement pendant {days} jours',
      fullTitle: 'La visite complète en une seule vidéo',
      fullText: 'Les {count} chapitres en {minutes} minutes. Choisissez un chapitre pour y aller directement.',
      madeUp: 'Tous les élèves présentés sont fictifs.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '23:47',
      paper1: 'Plans de cours',
      paper2: 'Quiz à corriger',
      paper3: 'Messages des familles',
      paper4: 'Bulletins',
      paper5: 'Lundi',
      nightSay:
        'C’est dimanche soir. Des cours à préparer. Des quiz à corriger. Des familles qui attendent une réponse. Et lundi est presque là.',
      nightShow: 'Dimanche soir',
      dawnSay:
        'Imaginez maintenant : vous ouvrez votre ordinateur, et votre semaine prend déjà forme. Voici TeacherHubPro.',
      dawnShow: 'Et si votre semaine prenait déjà forme ?',
      prepSay: 'Écrivez une phrase, et l’Agent de préparation rédige toute votre semaine.',
      sentence: 'Les fractions sur une droite graduée, avec un quiz vendredi',
      piece1: 'Plan',
      piece2: 'Diapositives',
      piece3: 'Fiches',
      piece4: 'Quiz',
      piece5: 'Mot aux familles',
      prepShow: 'Une phrase. Toute la semaine.',
      reviewSay: 'Vous la lisez, vous la modifiez, et rien ne part sans votre accord.',
      reviewShow: 'Rien ne part sans vous',
      standardsSay:
        'Voyez toute votre année sur une seule carte : chaque standard planifié, enseigné, évalué et acquis.',
      standardsShow: 'Toute votre année sur une carte',
      createSay:
        'Fiches, quiz et grilles d’évaluation, rédigés pour votre niveau et votre sujet en quelques secondes.',
      createShow: 'Prêt en quelques secondes',
      lessonSay:
        'Transformez un cours en diapositives, et chaque élève répond depuis son propre appareil.',
      lessonShow: 'Chaque élève répond',
      playSay:
        'Puis faites de la révision un jeu. Les réponses arrivent des téléphones, et toute la classe joue ensemble.',
      playShow: 'Toute la classe joue',
      revealSay: 'Après chaque question, le grand écran montre la bonne réponse, et pourquoi.',
      revealShow: 'La bonne réponse, et pourquoi',
      gradingSay:
        'Quand les travaux arrivent, l’IA suggère une note et un commentaire. Chaque décision vous revient.',
      gradingShow: 'L’IA suggère. Vous décidez.',
      skillsSay: 'Voyez qui est prêt à avancer, et qui aura besoin de vous demain.',
      skillsShow: 'Voyez qui a besoin de vous',
      familiesSay: 'Les familles suivent les progrès par un lien privé, sans créer de compte.',
      familiesShow: 'Les familles restent proches',
      languagesSay: 'Et le tout parle sept langues.',
      languagesShow: 'Sept langues',
      leadersSay: 'Pour la direction, toute l’école en une vue claire.',
      leadersShow: 'Toute votre école en vue',
      finaleSay:
        'Retrouvez vos dimanches soir. Essayez TeacherHubPro gratuitement pendant {days} jours, sans carte, sur teacherhubpro.com.',
    },
    hooks: {
      start: 'Que pouvez-vous faire en une minute ?',
      classes: 'Combien de minutes vous prend l’appel ?',
      planning: 'Et si préparer la semaine prenait moins de votre week-end ?',
      assistant: 'Besoin d’une fiche pour demain ?',
      presentations: 'Et si toutes les mains se levaient ?',
      prep: 'Et si une phrase préparait toute votre semaine ?',
      assignments: 'Une pile de copies à corriger ce soir ?',
      gradebook: 'Les bulletins sont pour vendredi ?',
      students: 'Qui aura le plus besoin de vous demain ?',
      games: 'Et si s’exercer ressemblait à un jeu ?',
      live: 'Quand votre classe a-t-elle applaudi les fractions ?',
      learning: 'Et si chaque élève avait son propre parcours ?',
      families: 'Les familles savent-elles comment s’est passée la semaine ?',
      substitutes: 'Absent demain, et rien n’est prêt ?',
      connections: 'Vous utilisez déjà Google, Microsoft ou Canva ?',
      schools: 'Que se passe-t-il vraiment dans votre école ?',
      growth: 'Qui aide l’enseignant à progresser ?',
      courses: 'Et si un cours complet commençait par un titre ?',
    },
    chapters: {
      start: {
        title: 'Premiers pas',
        intro: 'Inscrivez-vous en une minute et commencez avec une classe exemple toute prête.',
      },
      classes: {
        title: 'Classes, listes d’élèves et présences',
        intro: 'Importez vos élèves depuis un tableur et faites l’appel en quelques secondes.',
      },
      planning: {
        title: 'Planification des cours',
        intro:
          'Des plans hebdomadaires alignés sur le Common Core et les normes de Porto Rico, prêts à imprimer.',
      },
      assistant: {
        title: 'Assistant IA',
        intro:
          'Fiches d’exercices, quiz et grilles d’évaluation rédigés pour votre niveau et votre thème. Vous modifiez et décidez.',
      },
      presentations: {
        title: 'Présentations',
        intro:
          'Des diapositives rédigées par l’IA, prêtes à présenter ou à ouvrir dans Google Slides, Canva ou OneDrive.',
      },
      prep: {
        title: 'Agent de préparation',
        intro: 'Une phrase devient une semaine entière, et vous vérifiez tout avant l’envoi.',
      },
      assignments: {
        title: 'Devoirs et correction par l’IA',
        intro:
          'Transformez un PDF en devoir en ligne, partagez-le par lien et confirmez les notes suggérées par l’IA.',
      },
      gradebook: {
        title: 'Carnet de notes et bulletins',
        intro:
          'Catégories pondérées, semestres et bulletins, à partir des notes que vous avez confirmées.',
      },
      students: {
        title: 'Connaître chaque élève',
        intro:
          'Voyez les compétences de chaque élève, regroupez la classe selon ses besoins et planifiez un soutien que vous approuvez.',
      },
      games: {
        title: 'Jeux éducatifs',
        intro: 'Onze modes de jeu, une explication pour chaque réponse et le suivi des normes.',
      },
      live: {
        title: 'Jeux en direct en classe',
        intro:
          'Jouez ensemble sur grand écran pendant que les élèves répondent sur leur téléphone.',
      },
      learning: {
        title: 'Apprentissage adaptatif et suivi des élèves',
        intro:
          'Des parcours personnalisés et les premiers signes de qui pourrait avoir besoin d’aide.',
      },
      families: {
        title: 'Portail des familles',
        intro:
          'Les familles consultent notes, présences et nouvelles de l’école grâce à un lien privé, sans créer de compte.',
      },
      substitutes: {
        title: 'Dossiers pour remplaçants',
        intro: 'Tout ce dont un remplaçant a besoin, imprimé en un clic.',
      },
      connections: {
        title: 'Outils connectés',
        intro:
          'Fonctionne avec Google, Microsoft, Canva et la plateforme de cours de votre établissement.',
      },
      schools: {
        title: 'Pour les écoles et les districts',
        intro:
          'Utilisation, réglages, un registre des décisions de l’IA et vos données, au même endroit.',
      },
      growth: {
        title: 'Progresser comme enseignant',
        intro:
          'Un coach privé et une bibliothèque partagée entre enseignants vous aident à progresser.',
      },
      courses: {
        title: 'Cours',
        intro:
          'Créez un cours complet avec des normes, des images et des questions d’entraînement, et partagez-le par un lien privé.',
      },
    },
    steps: {
      signup: {
        title: 'Créez votre compte',
        text: 'Inscrivez-vous avec votre e-mail ou votre compte Google. Votre essai gratuit commence tout de suite, sans carte bancaire.',
        alt: 'La page d’inscription de TeacherHubPro avec les champs nom, e-mail et mot de passe.',
      },
      commandCenter: {
        title: 'Votre Centre de commande',
        text: 'Chaque matin, vous voyez les cours du jour, les travaux à corriger et les élèves qui pourraient avoir besoin d’aide, sur un seul écran.',
        alt: 'Le Centre de commande avec les cours du jour, les travaux à corriger et un élève qui pourrait avoir besoin d’aide.',
      },
      sampleClass: {
        title: 'Essayez avec une classe exemple',
        text: 'En un clic, ajoutez une classe exemple avec des élèves, des notes et des présences fictifs, pour tout essayer avant d’ajouter vos propres classes. Supprimez-la quand vous voulez.',
        alt: 'La page de la classe exemple avec six élèves fictifs.',
      },
      trySample: {
        title: 'Essayer sans inscription',
        text: 'Un visiteur peut ouvrir une école d’exemple en un clic, sans compte. Une barre indique le temps et les essais d’IA restants ; les e-mails, les paiements et les connexions restent désactivés, et elle est supprimée après 24 heures.',
        alt: 'Le tableau de bord d’une école d’exemple, avec la barre du temps et des essais d’IA restants.',
      },
      rosterImport: {
        title: 'Importez votre liste d’élèves',
        text: 'Téléversez un tableur avec les prénoms et les noms. Numéros d’élève, e-mails des parents, aménagements et langue de la famille sont des colonnes facultatives.',
        alt: 'Une liste de classe après l’import des élèves depuis un tableur.',
      },
      accommodations: {
        title: 'Tous les aménagements au même endroit',
        text: 'Notez une seule fois les aménagements de chaque élève. Ils apparaissent là où ils comptent, comme dans le dossier pour remplaçant, et restent réservés à vous et à votre établissement.',
        alt: 'La fiche d’un élève avec le champ des aménagements rempli.',
      },
      attendance: {
        title: 'Faites l’appel en quelques secondes',
        text: 'Indiquez présent, absent, en retard ou excusé pour chaque élève, ajoutez les minutes de retard et enregistrez la journée.',
        alt: 'La feuille d’appel avec un statut pour chaque élève.',
      },
      attendanceReport: {
        title: 'Les présences en un coup d’œil',
        text: 'Le rapport de présences montre le taux de chaque élève ainsi que chaque absence et chaque retard sur les dates choisies.',
        alt: 'Le rapport de présences avec le taux de présence de chaque élève.',
      },
      planner: {
        title: 'Planifiez votre semaine avec les normes',
        text: 'Rédigez votre plan hebdomadaire jour par jour et choisissez les normes dans les listes officielles du Common Core et de Porto Rico. Le texte de chaque code remplit vos attentes. L’application n’invente jamais de code de norme.',
        alt: 'Le planificateur hebdomadaire avec le sélecteur des normes de Porto Rico ouvert.',
      },
      schoolStandards: {
        title: 'L’IA suit vos standards',
        text: 'Choisissez la liste de standards de votre école : Common Core, Texas ou Porto Rico. L’IA prépare plans, supports et jeux avec les codes officiels de cette liste uniquement.',
        alt: 'Le formulaire de plan avec l’IA et la liste de standards de Porto Rico choisie.',
      },
      findState: {
        title: 'Trouvez les standards de votre État',
        text: 'Choisissez votre État et voyez quoi faire ensuite. Le Texas, le Washington, le New Jersey, le Montana et Porto Rico ont des normes incluses. Dans tout autre État, utilisez US Common Core ou importez vos propres codes.',
        alt: 'Les paramètres, avec le Texas choisi et sa liste de standards incluse.',
      },
      ownStandards: {
        title: 'Utilisez les standards de votre école',
        text: 'Collez la liste de votre école depuis Excel, comme un programme de religion ou les standards de votre district. Chaque ligne est vérifiée avant tout enregistrement, et la liste reste privée à votre école.',
        alt: 'La liste de standards d’une école, avec chaque ligne vérifiée et prête à enregistrer.',
      },
      planPrint: {
        title: 'Imprimez au format de votre établissement',
        text: 'Imprimez vos plans au format classique avec l’en-tête de votre établissement, ou dans un format simple d’une page.',
        alt: 'Un plan de cours hebdomadaire prêt à imprimer au format classique.',
      },
      curriculum: {
        title: 'Ajoutez vos guides de programme',
        text: 'Téléversez ou collez les progressions de votre établissement. L’IA les suit pour rédiger les plans, afin qu’ils correspondent à ce que vous enseignez.',
        alt: 'La page des guides de programme avec une progression prête à l’emploi.',
      },
      templates: {
        title: 'Partez d’un modèle',
        text: 'Commencez un plan à partir d’une unité toute prête ou de l’un de vos modèles, puis modifiez ce que vous voulez.',
        alt: 'La page des modèles avec des unités toutes prêtes.',
      },
      assistantForm: {
        title: 'Demandez à l’assistant IA',
        text: 'Choisissez une fiche d’exercices, un quiz ou un plan de cours, puis la matière, le niveau, le thème et la langue. Cochez Soutien ESL pour du matériel adapté aux élèves qui apprennent l’anglais, selon WIDA et les normes de Porto Rico.',
        alt: 'Le formulaire de l’assistant IA avec le type, le thème, le niveau et le soutien ESL.',
      },
      assistantResult: {
        title: 'Relisez le brouillon',
        text: 'Le brouillon est prêt en quelques secondes. Copiez-le, imprimez-le, faites-le lire à voix haute, ouvrez-le dans Canva ou enregistrez-le sur OneDrive.',
        alt: 'Une fiche d’exercices rédigée par l’assistant IA.',
      },
      assistantSources: {
        title: 'Appuyée par des sources fiables',
        text: 'Chaque brouillon est prêt à l’emploi tel quel. Si vous le souhaitez, ajoutez des liens vers des sites web fiables et adaptés aux enfants, comme la NASA, le Smithsonian et National Geographic, qui l’appuient ; ce qu’ils ne confirment pas est listé pour que vous le vérifiiez.',
        alt: 'Une fiche avec ses sources issues de sites web fiables et les affirmations à vérifier.',
      },
      rubric: {
        title: 'Créez des grilles d’évaluation',
        text: 'Partez de zéro ou laissez l’IA rédiger une grille, puis modifiez chaque critère et chaque niveau. Utilisez-la pour corriger les réponses écrites.',
        alt: 'Une grille d’évaluation avec critères et niveaux, prête à modifier.',
      },
      presentation: {
        title: 'Rédigez une présentation',
        text: 'Indiquez un thème et le nombre de diapositives, choisissez un style et modifiez chaque diapositive avant de présenter.',
        alt: 'Une présentation rédigée par l’IA, ouverte dans l’éditeur de diapositives.',
      },
      presentationActivity: {
        title: 'Diapositives d’activité',
        text: 'L’IA ajoute une mise en route et une vérification rapide. Transformez n’importe quelle diapositive en sondage, nuage de mots, réponse libre, dessin, vérification rapide ou auto-évaluation, puis modifiez la question et les choix.',
        alt: 'Une diapositive avec une vérification rapide : une question et des choix lettrés, dans l’éditeur de diapositives.',
      },
      presentationLive: {
        title: 'Présentez en direct',
        text: 'Les élèves rejoignent le cours avec un code PIN sur leur propre appareil et répondent pendant que vous présentez : sondages, nuages de mots, dessins et vérifications rapides. Vous décidez quand fermer les réponses et afficher les résultats. Les prénoms n’apparaissent pas sur le grand écran sauf si vous les affichez.',
        alt: 'L’écran du cours en direct de l’enseignant avec les réponses de la classe à une vérification rapide.',
      },
      lessonSummary: {
        title: 'Qu’est-ce que ma classe n’a pas compris ?',
        text: 'Après un cours en direct, l’IA lit les réponses et rédige ce que la classe semble ne pas avoir compris, avec ce qui le montre et une idée pour le réexpliquer. Elle ne voit les élèves que sous forme de numéros ; vous voyez leur prénom. Un brouillon privé, jamais une note.',
        alt: 'Le brouillon de l’IA sur ce qu’une classe n’a pas compris pendant un cours en direct, avec le prénom des élèves à côté de chaque point.',
      },
      presentationExport: {
        title: 'Présentez où vous voulez',
        text: 'Présentez depuis le navigateur, téléchargez en PowerPoint, envoyez vers Google Classroom et Slides, ouvrez dans Canva ou enregistrez sur OneDrive.',
        alt: 'Les options d’une présentation pour l’envoyer vers Google Classroom, Canva et OneDrive.',
      },
      prepStart: {
        title: 'Une phrase, une semaine entière',
        text: 'Écrivez ce que vous enseignez cette semaine. L’Agent de préparation rédige le plan, les diapositives et les fiches de chaque jour, un quiz pour vendredi et un mot pour les familles.',
        alt: 'Le formulaire de l’Agent de préparation avec une phrase qui décrit la semaine.',
      },
      prepReview: {
        title: 'Vous vérifiez avant tout envoi',
        text: 'Lisez chaque élément, gardez-le ou retirez-le, et modifiez l’e-mail aux familles. Rien n’est publié ni envoyé sans votre accord.',
        alt: 'La vérification de l’Agent de préparation avec le plan de la semaine, les fiches, le quiz et l’e-mail aux familles.',
      },
      assignmentList: {
        title: 'Tous vos devoirs au même endroit',
        text: 'Devoirs, dans le menu, liste les devoirs de chaque classe avec leur date de remise, s’ils sont déjà visibles par les élèves et qui les a remis. Créez-en un en haut et passez directement à ses questions.',
        alt: 'La page Devoirs d’une classe : un formulaire de nouveau devoir au-dessus de la liste des devoirs avec leurs dates et remises.',
      },
      pdfImport: {
        title: 'Transformez un PDF en devoir en ligne',
        text: 'Téléversez une fiche ou un contrôle en PDF. L’IA en extrait les questions dans un éditeur où vous vérifiez chacune avant d’enregistrer.',
        alt: 'Des questions importées d’un PDF, prêtes à vérifier et à enregistrer.',
      },
      studentLinks: {
        title: 'Partagez avec les liens des élèves',
        text: 'Chaque élève reçoit un lien privé : aucun compte ni mot de passe à gérer. Vous pouvez remplacer ou désactiver un lien à tout moment.',
        alt: 'La page des liens des élèves avec un lien pour chaque élève.',
      },
      studentAnswer: {
        title: 'Les élèves répondent sur n’importe quel appareil',
        text: 'Les élèves ouvrent leur lien sur un téléphone, une tablette ou un ordinateur, répondent et rendent leur travail. Les questions peuvent être lues à voix haute.',
        alt: 'Un élève qui répond à un devoir sur un téléphone.',
      },
      aiGrading: {
        title: 'L’IA suggère, vous décidez',
        text: 'Les questions à choix se corrigent toutes seules. Pour les réponses écrites, l’IA suggère une note et un commentaire, et rien ne compte tant que vous ne l’avez pas confirmé ou modifié.',
        alt: 'La réponse d’un élève avec une note suggérée par l’IA, en attente de confirmation par l’enseignant.',
      },
      gradebook: {
        title: 'Un carnet de notes qui fait les calculs',
        text: 'Des catégories pondérées, la moyenne générale de chaque élève, et uniquement les notes que vous avez confirmées.',
        alt: 'Le carnet de notes avec les catégories et la moyenne générale de chaque élève.',
      },
      reportCards: {
        title: 'Des bulletins en quelques minutes',
        text: 'Ajoutez une appréciation pour chaque élève et téléchargez les bulletins en PDF, un par un ou pour toute la classe.',
        alt: 'Des bulletins avec les notes par catégorie et l’appréciation de l’enseignant.',
      },
      gameBuilder: {
        title: 'Créez un jeu en quelques minutes',
        text: 'Écrivez vos propres questions ou laissez l’IA les rédiger, puis choisissez parmi onze modes, comme Quiz, Contre la montre, Association, Memory et Mots croisés.',
        alt: 'Le créateur de jeux avec des cartes de questions.',
      },
      sortGroups: {
        title: 'Trier en groupes',
        text: 'Les élèves placent chaque élément dans son groupe : seuls, en devoir ou en direct, où chacun touche sur son téléphone le groupe de chaque élément. Ensuite, ils peuvent s’entraîner uniquement sur les groupes manqués.',
        alt: 'Le créateur de jeux en Trier en groupes : le groupe « Plus de 1/2 » avec trois fractions.',
      },
      questionTypes: {
        title: 'Questions à écrire, curseur et sondage',
        text: 'En plus du choix multiple, les élèves peuvent écrire la réponse (accents et majuscules ne comptent pas), choisir un nombre sur un curseur avec des points s’ils s’en approchent, ou voter dans un sondage qui ne donne pas de points. Après un jeu en direct, vous voyez ce qu’ils ont écrit, sans noms.',
        alt: 'Une carte de question passée en curseur, avec sa plage, le bon nombre et la marge.',
      },
      gameReview: {
        title: 'Les élèves comprennent pourquoi',
        text: 'Après une partie, les élèves revoient les questions manquées avec la bonne réponse et une courte explication.',
        alt: 'Le bilan d’un élève après un jeu, avec les bonnes réponses et les explications.',
      },
      practiseMistakes: {
        title: 'S’entraîner sur ses erreurs',
        text: 'Après une partie, l’élève touche « M’entraîner sur mes erreurs » pour rejouer seulement ces questions, jusqu’à tout réussir. L’entraînement ne change jamais une note ni un score. Cela marche aussi après les jeux en direct.',
        alt: 'La partie d’entraînement d’un élève avec seulement les questions manquées.',
      },
      homework: {
        title: 'Des jeux en devoir',
        text: 'Donnez n’importe quel jeu de la classe en devoir avec une date de remise. Les élèves y jouent tranquillement depuis leur lien, autant qu’ils veulent ; les familles le voient sur leur portail. Vous voyez qui a fini, qui est en retard ou n’a pas commencé, le meilleur score de chaque élève et les questions les plus manquées. La notation reste désactivée sauf si vous l’activez.',
        alt: 'La page de progression d’un devoir : élèves ayant fini ou pas commencé, meilleurs scores et questions les plus manquées.',
      },
      aiExplanations: {
        title: 'Des explications rédigées pour vous',
        text: 'En un clic, l’IA rédige un court « pourquoi » pour chaque carte qui n’en a pas. Vous les lisez et les modifiez avant d’enregistrer.',
        alt: 'Des explications rédigées par l’IA, prêtes à être vérifiées par l’enseignant.',
      },
      coverage: {
        title: 'Voyez les normes que vous avez couvertes',
        text: 'Le rapport de couverture montre les résultats de la classe pour chaque norme indiquée, avec un clic pour retravailler ce qui en a besoin.',
        alt: 'Le rapport de couverture des normes d’une classe.',
      },
      presentationStandards: {
        title: 'Les diapositives comptent aussi dans le plan',
        text: 'Choisissez les classes et les normes d’une présentation : elles apparaissent comme planifiées sur la carte du programme de chaque classe. Rien n’est marqué comme enseigné tant que vous ne le dites pas.',
        alt: 'Les classes et les normes d’une présentation, choisies dans la liste officielle.',
      },
      curriculumMap: {
        title: 'Voyez toute l’année sur une carte',
        text: 'Toutes les normes du niveau de la classe : planifiées, enseignées, évaluées et acquises. Vous marquez d’un geste ce que vous avez enseigné, et la direction choisit le mois de chaque norme et voit combien de classes en sont à chaque étape.',
        alt: 'La carte du programme d’une classe, avec chaque norme planifiée, enseignée, évaluée ou acquise.',
      },
      liveLobby: {
        title: 'Lancez un jeu en direct',
        text: 'Affichez le jeu sur grand écran. Les élèves scannent le code QR ou saisissent un PIN à 6 chiffres, puis touchent leur nom dans votre liste. Depuis leur propre page, un seul geste suffit.',
        alt: 'La salle d’attente du jeu en direct avec un code QR, le PIN et les élèves qui ont rejoint.',
      },
      livePlayer: {
        title: 'Les élèves jouent sur leur téléphone',
        text: 'Chaque élève répond sur son propre appareil, contre la montre, avec des points pour la rapidité et les séries.',
        alt: 'Un élève qui répond à une question d’un jeu en direct sur un téléphone.',
      },
      liveSupports: {
        title: 'Les aides suivent l’élève',
        text: 'Les aides d’un élève le suivent dans le jeu : lettres faciles à lire, questions lues à voix haute, calculatrice et tous les points de vitesse s’il a besoin de plus de temps. Seul son propre écran les montre.',
        alt: 'Une question de jeu en direct sur le téléphone d’un élève, avec un bouton d’écoute et des lettres faciles à lire.',
      },
      liveReveal: {
        title: 'Révéler, expliquer, continuer',
        text: 'Après chaque question, le grand écran montre la bonne réponse, les réponses de la classe et l’explication, puis le classement.',
        alt: 'Le grand écran avec la bonne réponse, les réponses de la classe et l’explication.',
      },
      liveTeams: {
        title: 'Jouer en équipes',
        text: 'Répartissez la classe en 2 à 6 équipes de couleur. Chaque équipe marque la moyenne de ses joueurs : une petite équipe peut donc gagner.',
        alt: 'Le grand écran classant les équipes de couleur selon leur moyenne de points.',
      },
      learningPath: {
        title: 'Des parcours d’apprentissage personnalisés',
        text: 'Rédigez une courte série de leçons pour un élève, sur le sujet dont il a besoin. Vous la modifiez, puis l’attribuez à son lien.',
        alt: 'Un parcours d’apprentissage rédigé pour un élève, ouvert dans l’éditeur.',
      },
      studentLesson: {
        title: 'Des leçons au rythme de chaque élève',
        text: 'L’élève lit chaque leçon, répond à une petite vérification et voit son score. Vous suivez sa progression.',
        alt: 'Un élève qui suit une leçon sur un téléphone.',
      },
      insights: {
        title: 'Repérez qui pourrait avoir besoin d’aide',
        text: 'La page de chaque élève réunit notes, présences et observations. Un résumé de l’IA propose des pistes que vous pouvez envisager.',
        alt: 'La page d’un élève avec ses notes, ses présences et un résumé de l’IA.',
      },
      announcements: {
        title: 'Publiez des nouvelles pour les familles',
        text: 'Publiez une annonce pour toute l’école ou pour une classe. Les familles la lisent dans leur portail, et vous pouvez aussi envoyer un seul e-mail à chaque famille, dans sa langue.',
        alt: 'La page des annonces avec une sortie scolaire publiée pour toute l’école.',
      },
      schoolCalendar: {
        title: 'Un calendrier scolaire que les familles peuvent suivre',
        text: 'Ajoutez les jours sans école et les événements de l’école. Les familles voient les 90 prochains jours dans leur portail et peuvent ajouter le calendrier à leur téléphone.',
        alt: 'Le calendrier scolaire avec un jour sans école et une soirée pour les familles.',
      },
      lunchMenu: {
        title: 'Le menu de la cantine de la semaine',
        text: 'Saisissez le repas de chaque jour avec ses notes sur les allergies, copiez la semaine dernière pour gagner du temps ou ajoutez le menu du mois en PDF. Les familles voient cette semaine et la suivante dans leur portail.',
        alt: 'La page du menu de la cantine avec une semaine de repas et des notes sur les allergies.',
      },
      familyForms: {
        title: 'Les formulaires que les familles renvoient',
        text: 'Publiez le règlement, les formulaires et les autorisations. Les familles les téléchargent et renvoient des copies signées depuis leur téléphone ; vous approuvez chacune ou demandez des modifications, et chaque ouverture est enregistrée.',
        alt: 'La liste des retours avec le statut de chaque élève pour une autorisation.',
      },
      familyConsent: {
        title: 'Le consentement des familles, signé en ligne',
        text: 'Demandez aux familles un oui ou un non : une sortie, des photos, ou l’utilisation des informations des élèves et des outils d’IA. Les familles signent dans leur portail en tapant leur nom ; vous voyez qui a répondu, relancez celles qui n’ont pas répondu et téléchargez le registre. Votre école peut aussi exiger un consentement avant que les liens des élèves s’ouvrent, ou avant que l’IA travaille sur leurs devoirs.',
        alt: 'Les réponses à une demande d’autorisation de photos, avec la réponse et la signature de chaque famille.',
      },
      progressReports: {
        title: 'Des bulletins de progrès signés par les familles',
        text: 'Envoyez à chaque famille une copie du bulletin de son enfant en un clic : les notes que vous avez confirmées, les présences et votre commentaire, figés tels qu’ils étaient ce jour-là. Les familles le lisent dans leur portail et signent qu’elles l’ont lu ; vous voyez qui a signé, relancez les autres avec un nouveau lien et téléchargez le registre.',
        alt: 'Un envoi de bulletins de progrès, avec la famille de chaque élève marquée signée ou en attente.',
      },
      pickupList: {
        title: 'Contacts et liste de sortie',
        text: 'Gardez les parents et les contacts d’urgence de chaque élève, et imprimez qui peut venir le chercher. Les familles vérifient les leurs dans le portail, numéros en partie masqués.',
        alt: 'Une liste de sortie à imprimer : qui peut venir chercher chaque élève et qui appeler en cas d’urgence.',
      },
      familyMessages: {
        title: 'Messages avec les familles',
        text: 'Les familles écrivent à l’enseignant(e) de leur enfant depuis leur portail, et l’enseignant(e) répond dans l’application. L’e-mail signale seulement qu’un message attend, jamais son contenu.',
        alt: 'Une conversation entre une famille et l’enseignant(e), avec la zone de réponse.',
      },
      parentPortal: {
        title: 'Tenez les familles informées',
        text: 'Les familles ouvrent un lien privé pour voir les notes confirmées et les présences. Les mots hebdomadaires de l’Agent de préparation peuvent être envoyés à chaque famille dans sa langue.',
        alt: 'Le portail des familles sur un téléphone avec les notes et les présences.',
      },
      subPacket: {
        title: 'Soyez prêt pour un remplaçant',
        text: 'Le dossier pour remplaçant réunit votre emploi du temps, votre liste d’élèves, vos plans, vos routines et vos contacts, prêt à imprimer.',
        alt: 'Un dossier pour remplaçant avec l’emploi du temps, la liste d’élèves et les routines.',
      },
      integrations: {
        title: 'Connectez vos outils',
        text: 'Connectez Google Classroom, Google Drive, Microsoft OneDrive et Teams, Canva et votre agenda. Vous choisissez ce qui est partagé, outil par outil.',
        alt: 'La page Outils connectés avec Google, Microsoft et Canva.',
      },
      schoolSystems: {
        title: 'La plateforme de cours de votre établissement',
        text: 'Les établissements peuvent ouvrir TeacherHubPro dans Canvas, Schoology, Moodle et D2L Brightspace et y renvoyer les notes confirmées, grâce au standard LTI 1.3. Disponible sur demande.',
        alt: 'La section des systèmes de l’établissement dans Outils connectés.',
      },
      schoolOverview: {
        title: 'La vue d’ensemble de l’école',
        text: 'Les chefs d’établissement voient comment chaque enseignant utilise l’application et peuvent activer ou désactiver les fonctions IA et les signalements d’élèves pour toute l’école.',
        alt: 'La vue d’ensemble de l’école avec l’utilisation par enseignant et les réglages pour toute l’école.',
      },
      applyForm: {
        title: 'La demande d’inscription en ligne',
        text: 'Les familles postulent depuis un lien sur votre site. Le formulaire s’ouvre avec le logo et le nom de votre école, les remercie dans leur langue et fonctionne sur tout téléphone.',
        alt: 'La demande d’inscription en ligne sur un téléphone, avec le logo et le nom de l’école en haut.',
      },
      admissions: {
        title: 'Demandes d’inscription en ligne',
        text: 'Partagez un lien, et les familles font leur demande en ligne dans leur langue : parents, adresse et chaque enfant. Vous examinez chaque demande, gardez des notes que la famille ne voit jamais, et l’acceptez ou la refusez.',
        alt: 'Une demande avec l’élève, les parents, le statut et les notes de l’école.',
      },
      schoolUsers: {
        title: 'Gérez les utilisateurs de l’école',
        text: 'Attribuez le bon rôle aux enseignants et aux administrateurs, et confiez une classe à un autre enseignant quand quelqu’un part.',
        alt: 'La page des utilisateurs de l’école avec les rôles.',
      },
      approvals: {
        title: 'Un registre de chaque décision de l’IA',
        text: 'Le travail de l’IA n’atteint les élèves et les familles qu’après l’approbation d’un enseignant. Le registre des approbations montre qui a approuvé quoi et quand, sans noms ni notes d’élèves.',
        alt: 'Le registre des approbations avec ce que les enseignants ont approuvé.',
      },
      dataExport: {
        title: 'Vos données restent les vôtres',
        text: 'Téléchargez toutes les données de votre école à tout moment, ou supprimez vous-même l’école et ses données.',
        alt: 'La page des paramètres avec le téléchargement et la suppression des données de l’école.',
      },
      languages: {
        title: 'Sept langues',
        text: 'Utilisez l’application en anglais, espagnol, français, portugais, allemand, italien ou chinois. L’IA écrit dans la langue que vous choisissez.',
        alt: 'La page des paramètres avec le choix de la langue.',
      },
      questionStandards: {
        title: 'Des normes sur chaque question',
        text: 'Associez à chaque question les normes qu’elle évalue. L’IA les suggère et vous approuvez.',
        alt: 'Un éditeur de questions avec des normes sur chaque question.',
      },
      skillGroups: {
        title: 'Voir qui a besoin de quoi',
        text: 'Les notes confirmées donnent à chaque élève un niveau sur chaque norme. Intelligence de classe regroupe la classe en à revoir, à pratiquer et acquis, avec les preuves.',
        alt: 'La page des compétences d’une classe avec les élèves groupés par niveau pour chaque norme.',
      },
      supportPlan: {
        title: 'Un plan de soutien par groupe',
        text: 'Pour chaque groupe, l’IA rédige un plan de soutien avec des activités et des minutes, sans nom d’élève. Vous le modifiez et l’approuvez, puis créez sa fiche ou son jeu.',
        alt: 'Un brouillon de plan de soutien de l’IA avec un objectif et des activités minutées.',
      },
      followUp: {
        title: 'Vérifier que ça a marché',
        text: 'Un contrôle de suivi montre le score de chaque élève avant et après le plan. Vous notez le résultat, et le Centre de commande compte le temps gagné.',
        alt: 'Le suivi d’un plan de soutien avec les scores avant et après.',
      },
      learningProfile: {
        title: 'Un profil pour chaque élève',
        text: 'Le profil d’apprentissage de chaque élève montre ses forces, ses progrès, l’historique et les aides, à partir des seules notes confirmées.',
        alt: 'Le profil d’apprentissage d’un élève avec ses forces et ses progrès.',
      },
      learningSupports: {
        title: 'Des aides, pas des étiquettes',
        text: 'Cochez ce dont un élève a besoin, jamais une étiquette. Ses pages s’ouvrent avec des outils comme des lettres faciles à lire, une question à la fois et la lecture à voix haute.',
        alt: 'Les aides d’un élève, cochées par domaine de besoin.',
      },
      observations: {
        title: 'Voyez ce qui revient',
        text: 'Notez ce que vous voyez en quelques gestes, jamais un diagnostic. TeacherHubPro montre la tendance au fil du temps, suggère des aides à essayer et garde chaque note pour vous.',
        alt: 'Le journal d’observations d’un enseignant avec un graphique par semaine et des aides à essayer.',
      },
      adaptedAssignment: {
        title: 'Devoirs adaptés',
        text: 'Demandez une version d’un devoir pour des élèves choisis. Ils la voient sous le même titre, sans étiquette. Plus facile d’accès, jamais plus facile à réussir.',
        alt: 'Un devoir avec une version adaptée pour des élèves choisis.',
      },
      adaptedGame: {
        title: 'Jeux adaptés',
        text: 'Les élèves choisis jouent leur propre version d’un jeu en devoir, sans étiquette, et leurs bonnes réponses comptent toujours.',
        alt: 'Un jeu avec une version adaptée pour des élèves choisis.',
      },
      studyHelper: {
        title: 'Un assistant d’étude',
        text: 'Quand vous l’activez, les élèves posent des questions sur les thèmes de leur classe à un assistant d’étude, sur leur propre lien. Il reste dans le sujet et vous pouvez lire chaque conversation.',
        alt: 'Un élève interroge l’assistant d’étude sur les fractions, sur un téléphone.',
      },
      projects: {
        title: 'Projets concrets',
        text: 'L’IA rédige un projet concret avec une grille. Vous le modifiez et l’assignez, et quand les élèves le rendent, l’IA suggère une note que vous confirmez.',
        alt: 'Un brouillon de projet concret avec des jours, des tâches et une grille.',
      },
      familyCards: {
        title: 'Fiches d’apprentissage pour les familles',
        text: 'L’IA rédige une fiche qui explique une compétence dans la langue de la famille. Les familles la voient seulement après que vous l’avez vérifiée et partagée.',
        alt: 'Le téléphone d’une famille avec une fiche sur une compétence que l’enfant apprend.',
      },
      familySupports: {
        title: 'Les familles voient ce qui aide',
        text: 'Choisissez les aides que la famille voit. Son portail explique ce que chacune apporte à l’école, avec une idée simple pour la maison. Vous pouvez arrêter le partage à tout moment.',
        alt: 'Le téléphone d’une famille avec ce qui aide son enfant, à l’école et à la maison.',
      },
      schoolLearning: {
        title: 'L’apprentissage dans toute l’école',
        text: 'La direction voit les niveaux de compétence de toutes les classes à partir de résultats confirmés, sans nom d’élève, et leur évolution.',
        alt: 'Le tableau de bord de l’école avec les niveaux de compétence par classe.',
      },
      impactReport: {
        title: 'Rapports d’impact vérifiés',
        text: 'Les rapports, construits uniquement à partir de données confirmées, comparent l’avant et le pendant, puis se publient en lien scellé que vous pouvez partager ou désactiver.',
        alt: 'Un rapport d’impact vérifié comparant l’avant et le pendant.',
      },
      privacyCenter: {
        title: 'Le centre de confidentialité',
        text: 'Voyez combien de temps les données sont gardées et qui a ouvert chaque dossier d’élève. Un directeur voit l’apprentissage de l’école sans ouvrir de dossier hors de ses classes.',
        alt: 'Le centre de confidentialité avec la conservation des données et le journal des accès.',
      },
      pilot: {
        title: 'Un pilote structuré',
        text: 'Lancez un pilote avec des objectifs comme l’assiduité ou les heures gagnées. Un panneau en direct les suit, et Terminer fige le rapport.',
        alt: 'Un pilote d’école avec ses objectifs et les progrès à ce jour.',
      },
      growthCoach: {
        title: 'Votre coach privé',
        text: 'Fixez des objectifs et réfléchissez à vos cours, et le coach suggère des idées à essayer. C’est privé : vous seul le voyez.',
        alt: 'Le coach d’un enseignant avec un objectif et des idées à essayer.',
      },
      sharedLibrary: {
        title: 'Partager avec d’autres enseignants',
        text: 'Partagez grilles et plans avec votre école ou tous les enseignants. Le travail partagé est d’abord vérifié, et vous pouvez copier ce que d’autres partagent.',
        alt: 'La bibliothèque partagée avec des grilles et des plans d’enseignants.',
      },
      courseOutline: {
        title: 'Un cours complet à partir d’un titre',
        text:
          'Écrivez un titre, choisissez la matière et le niveau. L’IA propose les unités et les leçons avec les normes de votre liste, et vous changez ce que vous voulez.',
        alt: 'Un cours avec ses unités et ses leçons, chacune avec ses normes.',
      },
      courseLesson: {
        title: 'Des leçons déjà illustrées',
        text:
          'L’IA rédige la lecture, une illustration et des questions d’entraînement. Faites une nouvelle image avec l’IA, dessinez un schéma ou importez la vôtre. Les élèves ne voient rien tant que vous n’avez pas dit que c’est prêt.',
        alt:
          'Une leçon ouverte dans l’éditeur, avec une illustration faite par l’IA et les boutons pour la changer.',
      },
      courseStudent: {
        title: 'Les élèves apprennent depuis un lien privé',
        text:
          'Ils lisent, regardent les images et répondent à des questions d’entraînement sur n’importe quel appareil, sans compte. Vous voyez qui a terminé chaque leçon.',
        alt: 'Une leçon avec une illustration sur le téléphone d’un élève.',
      },
    },
  },
};
