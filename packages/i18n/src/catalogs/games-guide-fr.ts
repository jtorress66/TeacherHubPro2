import type { GamesGuideMessages } from './marketing-types.ts';

// Le guide des jeux (/help/games) et son résumé d’une page, en français.
export const gamesGuideFr: GamesGuideMessages = {
  gamesGuide: {
    metaTitle: 'Guide des jeux : comment fonctionnent les jeux de TeacherHubPro',
    metaDescription:
      'Pas à pas : créez un jeu, laissez les élèves jouer seuls, animez un jeu en direct par équipes, faites réviser les erreurs, donnez des devoirs et décidez ce qui compte comme note.',
    title: 'Comment fonctionnent les jeux',
    intro:
      'Tout sur les jeux de TeacherHubPro au même endroit, pas à pas. Commencez par la vue d’ensemble, puis allez à la partie dont vous avez besoin.',
    contents: 'Sur cette page',
    summaryLink: 'Résumé d’une page à imprimer',
    watchTour: 'Voir la visite des jeux',
    helpLink: 'Guide des jeux : comment ils fonctionnent, pas à pas',
    appLink: 'Comment fonctionnent les jeux',

    bigPictureTitle: 'Vue d’ensemble',
    bigPicture1:
      'Un jeu est un ensemble de questions ou de cartes que vous écrivez une fois, ou que l’IA écrit pour que vous les relisiez. Attribuez-le à l’une de vos classes pour que ses élèves puissent y jouer.',
    bigPicture2: 'Le même jeu s’utilise de trois façons :',
    way_own:
      'Seuls : chaque élève ouvre son lien personnel (sans compte ni mot de passe) et joue quand il veut, autant qu’il veut.',
    way_live:
      'En direct en classe : vous affichez un PIN au tableau, les élèves se connectent sur leur téléphone et tout le monde répond à la même question en même temps, seul ou par équipes.',
    way_homework:
      'En devoir : vous choisissez une date de remise, les élèves jouent depuis leur lien, et vous voyez qui a fini, qui est en retard et quelles questions ont été les plus manquées.',
    bigPicture3:
      'Un jeu sert à s’entraîner tant que vous n’en décidez pas autrement : rien n’arrive au carnet de notes sans que vous activiez la notation et confirmiez les scores. Les entraînements ne comptent jamais.',

    modesTitle: 'Les 11 modes de jeu',
    modesIntro:
      'Le mode décide de ce que font les élèves. Ce que vous écrivez décide des modes possibles : questions, affirmations, phrases, termes et définitions, étapes ou groupes.',
    modeCol: 'Mode',
    doesCol: 'Ce que font les élèves',
    writeCol: 'Ce que vous écrivez',
    practiseCol: 'M’entraîner sur mes erreurs',
    liveCol: 'En direct en classe',
    yes: 'Oui',
    no: 'Non',
    mode_quiz:
      'Répondre à chaque question : choisir une option, écrire la réponse, glisser jusqu’à un nombre ou voter dans un sondage.',
    mode_time_attack: 'Les mêmes questions contre une horloge de 60 secondes.',
    mode_true_false: 'Dire si chaque affirmation est vraie ou fausse.',
    mode_fill_blanks: 'Écrire le mot qui manque dans chaque phrase.',
    mode_flashcards: 'Retourner chaque carte et dire s’ils la savaient.',
    mode_matching: 'Associer chaque terme à sa définition.',
    mode_memory: 'Retourner les cartes deux par deux pour trouver chaque terme et sa définition.',
    mode_word_search: 'Trouver les termes cachés dans une grille de lettres.',
    mode_crossword: 'Remplir des mots croisés à partir des définitions.',
    mode_sequence: 'Remettre les étapes dans le bon ordre.',
    mode_drag_drop: 'Placer chaque élément dans son groupe.',
    modesAll:
      'Choisissez « Tous les modes (l’élève choisit) » et les élèves prennent n’importe quel mode adapté à ce que vous avez écrit. Un jeu de termes et définitions peut alors aussi se jouer en quiz.',

    makeTitle: 'Créer un jeu',
    make1: 'Ouvrez Jeux. Dans « Créer un jeu », tapez un titre et choisissez le mode et la classe.',
    make2:
      'Écrivez les cartes : une question, affirmation, phrase, terme, étape ou groupe par carte. Ou choisissez « Modifier en texte » et collez-en un par ligne.',
    make3:
      'Ou laissez l’IA l’écrire : dans « Rédiger un jeu avec l’IA », indiquez un sujet et le nombre de cartes. Vous lisez et modifiez chaque carte avant d’enregistrer.',
    make4:
      'Ajoutez une image à une carte si cela aide, avec une courte description pour ceux qui ne peuvent pas la voir. N’utilisez jamais de photos montrant des élèves.',
    make5: 'Étiquetez les cartes avec les normes qu’elles travaillent, si votre école en utilise.',
    make6:
      'Enregistrez. Appuyez sur Aperçu pour y jouer vous-même : les aperçus ne sont jamais enregistrés.',
    makeTypes:
      'Les cartes de question ont quatre types : Choix multiple, Écrire la réponse (vous indiquez les réponses acceptées), Curseur (un nombre, avec la marge que vous autorisez) et Sondage (pas de bonne réponse ; jamais noté).',
    makeExplanations:
      'Les élèves apprennent mieux quand ils voient pourquoi. Écrivez une courte explication sur chaque carte, ou appuyez sur « Demander à l’IA d’écrire les explications » : l’IA en rédige une pour chaque carte qui n’en a pas, et vous les modifiez avant d’enregistrer.',

    ownTitle: 'Les élèves jouent seuls',
    own1: 'Donnez aux élèves leurs liens : dans la classe, ouvrez Liens des élèves et créez-les. Chaque lien ouvre la page de l’élève ; il n’y a ni compte ni mot de passe.',
    own2: 'Le jeu apparaît sous Jeux, sur la page de chaque élève de la classe du jeu.',
    own3: 'Les élèves répondent à leur rythme. À la fin, ils voient leur score et « Revois tes réponses » : chaque question manquée, avec la bonne réponse et son explication.',
    own4: '« Rejouer » lance une nouvelle partie. Le classement ne montre jamais de noms complets.',
    ownPractise:
      'En Quiz, Contre la montre, Vrai ou faux, Textes à trous, Association et Cartes mémoire, les élèves ont aussi « M’entraîner sur mes erreurs » : une partie avec seulement les cartes manquées, jusqu’à tout réussir. Contre la montre se révise sans horloge. L’entraînement n’est jamais enregistré : il ne change ni un score, ni une note, ni un devoir.',
    ownAnswers:
      'Quand un jeu compte comme une note qui garde la meilleure tentative ou la moyenne, les élèves voient quelles questions ils ont manquées mais pas les bonnes réponses, pour que rejouer ne fasse pas monter la note injustement. Avec « Première tentative », ou sans notation, ils voient les réponses et les explications.',

    liveTitle: 'Animer un jeu en direct',
    liveIntro:
      'Les jeux en direct fonctionnent avec les jeux Quiz, Vrai ou faux et Trier en groupes, et avec les jeux « Tous les modes » faits de questions ou d’affirmations.',
    live1:
      'Ouvrez Jeux en direct et choisissez le jeu. Choisissez En direct (tout le monde répond en même temps, sur votre tableau) ou À son rythme (chaque élève joue de son côté pendant le cours).',
    live2:
      'Pour un jeu en direct, vous pouvez choisir un nombre d’équipes. Les élèves sont répartis en équipes en arrivant, et le tableau affiche le score de chaque équipe. Les équipes ne jouent qu’en direct.',
    live3:
      'Lancez. Le tableau affiche le PIN et l’adresse à ouvrir. Les élèves l’ouvrent sur n’importe quel téléphone ou ordinateur, tapent le PIN et touchent leur nom.',
    live4:
      'Quand tout le monde est là, lancez les questions. Après chacune, le tableau révèle la bonne réponse et comment la classe a répondu ; vous passez à la suite quand vous êtes prêt.',
    live5:
      'À la fin, vous voyez les résultats finaux, le classement et les scores des équipes. « Voir ce que les élèves ont écrit » montre les réponses écrites, et « Donner en devoir » envoie le jeu à la maison.',
    live6: 'Le téléphone de chaque élève propose ensuite « M’entraîner sur mes erreurs ».',
    liveNote:
      'Les jeux en direct servent à apprendre : ils ne deviennent jamais des notes. La page de chaque jeu affiche ses « Statistiques en direct » : les questions les plus difficiles et la réussite de chaque élève.',

    homeworkTitle: 'Devoirs',
    homework1:
      'Sur la page du jeu, dans Devoirs, choisissez la date de remise (et une heure, sinon c’est la fin de la journée) et appuyez sur « Donner en devoir ». Le jeu doit avoir une classe.',
    homework2:
      'Les élèves le voient en haut de la page de leur lien avec « À rendre le … », puis « Fait ✓ » quand ils ont joué. Ils peuvent y jouer autant qu’ils veulent, sans minuterie à chaque question.',
    homework3:
      'Après la date de remise, il reste jouable et marqué en retard. « Fermer le devoir » le retire des pages des élèves et des familles, « Rouvrir le devoir » le remet, et « Supprimer le devoir » ne supprime que le devoir, jamais le jeu ni ses parties.',
    homework4:
      '« Voir la progression » montre chaque élève comme Fait, Fait en retard ou Pas commencé, avec les essais, le meilleur score et la première partie, ainsi que les questions les plus manquées au premier essai (des nombres seulement, sans noms).',
    homework5:
      'Les familles le voient sur leur portail avec la date de remise et s’il est fait, jamais avec un score.',
    homeworkGrading:
      'Un devoir ne crée pas de note à lui seul : c’est le réglage Notation du jeu qui décide, expliqué ci-dessous.',

    gradingTitle: 'Notes',
    gradingIntro:
      'La notation est désactivée pour tout nouveau jeu. Activez-la seulement si vous voulez qu’un jeu compte.',
    grading1:
      'Sur la page du jeu, dans Notation, cochez « Compter comme une note », indiquez les points et la catégorie du carnet de notes, et choisissez la tentative qui compte : Meilleure tentative, Première tentative ou Moyenne des tentatives. Enregistrez.',
    grading2:
      'À mesure que les élèves jouent, le tableau Résultats affiche une note provisoire pour chacun.',
    grading3:
      'Vérifiez les notes, modifiez celles que vous voulez et appuyez sur « Confirmer les notes ». Seules les notes confirmées arrivent au carnet de notes, aux bulletins et au portail famille.',
    rulesTitle: 'Quatre règles à retenir :',
    rule1: 'Les entraînements et les aperçus ne comptent jamais.',
    rule2: 'Les jeux en direct ne deviennent jamais des notes.',
    rule3:
      'Avec Meilleure tentative ou Moyenne des tentatives, les élèves ne voient pas les bonnes réponses après une partie. Avec Première tentative, ils les voient.',
    rule4:
      'Changer la classe d’un jeu désactive sa notation : la note appartenait à l’ancienne classe.',

    seeTitle: 'Ce que voient les élèves et les familles',
    seeStudents: 'Les élèves, sur la page de leur lien :',
    student1:
      'D’abord les devoirs, avec les dates de remise et « Fait ✓ » ; puis les travaux, les parcours d’apprentissage et les jeux de la classe.',
    student2:
      'Dans un jeu : une question à la fois, leur score, leur révision, « Rejouer » et « M’entraîner sur mes erreurs ».',
    student3:
      'Dans un jeu en direct : le PIN, leur nom dans la liste de la classe, la question sur leur téléphone et leur équipe.',
    seeFamilies:
      'Les familles, sur le portail famille : les jeux en devoir avec leurs dates de remise et s’ils sont faits, et un résumé des parties de leur enfant. Les notes des jeux n’apparaissent qu’une fois que vous les confirmez.',

    faqTitle: 'Questions fréquentes',
    q1: 'L’entraînement change-t-il une note ?',
    a1: 'Non. Les entraînements et les aperçus ne sont jamais enregistrés : ils ne changent ni un score, ni une note, ni un devoir.',
    q2: 'Les élèves peuvent-ils jouer un devoir après la date de remise ?',
    a2: 'Oui. Il est marqué en retard jusqu’à ce que vous le fermiez. Fermez-le pour le retirer des pages des élèves.',
    q3: 'Pourquoi ne puis-je pas donner un devoir ni activer la notation ?',
    a3: 'Le jeu doit avoir une classe. Choisissez-en une en haut de la page du jeu et enregistrez.',
    q4: 'Pourquoi mes élèves ne voient-ils pas les bonnes réponses après une partie ?',
    a4: 'Le jeu compte comme une note qui garde la meilleure tentative ou la moyenne. Montrer les réponses permettrait de monter la note en rejouant. Choisissez Première tentative, ou désactivez la notation, pour les montrer.',
    q5: 'Quels jeux puis-je jouer en direct ?',
    a5: 'Les jeux Quiz, Vrai ou faux et Trier en groupes, et les jeux « Tous les modes » faits de questions ou d’affirmations. Tout jeu peut se jouer depuis les liens des élèves et en devoir.',
    q6: 'Les élèves ont-ils besoin d’un compte ?',
    a6: 'Non. Ils utilisent leur lien personnel, ou le PIN et leur nom dans un jeu en direct.',
    q7: 'Que fait « Tous les modes » ?',
    a7: 'Les élèves choisissent n’importe quel mode adapté à ce que vous avez écrit. Un jeu de termes et définitions peut aussi se jouer en quiz.',
    q8: 'Qui voit le nom des élèves ?',
    a8: 'Vous. Les classements ne montrent jamais de noms complets, les questions les plus manquées montrent des nombres sans noms, et chaque famille ne voit que son enfant.',

    summaryTitle: 'Les jeux en un coup d’œil',
    summaryIntro: 'Un résumé d’une page du guide des jeux, à imprimer ou à garder près de vous.',
    summaryWays: 'Trois façons de jouer',
    summaryModes: 'Les 11 modes',
    summaryGrades: 'Notes',
    summaryGradesOff:
      'La notation est désactivée jusqu’à ce que vous l’activiez, et ne compte qu’une fois confirmée.',
    summaryFull: 'Lire le guide complet',
  },
};
