import type { Locale } from '@thp/i18n';
import type { Applicant } from '../admission-helpers.ts';

/** What the tour's teacher types, in each language, so every screenshot reads naturally. */
export interface TourWords {
  readonly schoolName: string;
  readonly className: string;
  readonly quizTitle: string;
  /**
   * The quiz's two questions: daily shadows (5-ESS1-2) and the Sun's brightness (5-ESS1-1). The
   * PDF has Latin letters only, so the Chinese tour imports an English quiz.
   */
  readonly quizQuestions: readonly [string, string];
  readonly prepSentence: string;
  readonly guideTitle: string;
  readonly guideText: string;
  /** The school's own standards list: its name, and what four standards say. */
  readonly ownListName: string;
  readonly ownStandards: readonly [string, string, string, string];
  readonly routines: string;
  /** A school announcement, and two days on the school calendar. */
  readonly newsTitle: string;
  readonly newsBody: string;
  readonly noSchoolDay: string;
  readonly familyEvent: string;
  /** A permission slip posted to the sample class. */
  readonly slipTitle: string;
  /** A photo-release request to every family, and the name a parent signs with. */
  readonly consentTitle: string;
  readonly consentDetails: string;
  readonly parentName: string;
  /** Progress reports sent to every family of the sample class. */
  readonly progressTitle: string;
  /** A family's message to the teacher, and the teacher's reply. */
  readonly familyQuestion: string;
  readonly teacherReply: string;
  /** A made-up family applying online. */
  readonly applicant: Applicant;
  /** Three tests and a follow-up check on the science standards, for the skills pages. */
  readonly skillTests: readonly [string, string, string, string];
  /** The support plan's goal as the teacher words it, and the outcome they record. */
  readonly planGoal: string;
  readonly outcomeNote: string;
  /** One of Lucía's interests, on her learning profile. */
  readonly interest: string;
  /** A space quiz game for the imported class (one question a line, * marks the answer). */
  readonly spaceGame: string;
  readonly spaceGameContent: string;
  /** What a student asks the study helper. */
  readonly helperQuestion: string;
  /** A real-world project: its angle, and the title the teacher gives it. */
  readonly projectAngle: string;
  readonly projectTitle: string;
  /** The course AI outlines. */
  readonly courseTitle: string;
  /** The family card's title, as the teacher checks it. */
  readonly familyCardTitle: string;
  /** A verified impact report and a pilot. */
  readonly impactTitle: string;
  readonly pilotName: string;
  /** A growth goal and a lesson reflection (no student names). */
  readonly growthGoal: string;
  readonly growthWentWell: string;
  /** What the teacher says about work shared in the library. */
  readonly shareSummary: string;
  /** Three students' accommodations, for the imported roster. */
  readonly needs: readonly [string, string, string];
}

export const tourWords: Readonly<Record<Locale, TourWords>> = {
  en: {
    schoolName: 'Riverside Elementary',
    className: 'Science 4',
    quizTitle: 'Space quiz',
    quizQuestions: [
      'At sunrise a tree has a long shadow. When is its shadow shortest: at noon or at sunset?',
      'True or false: the Sun looks brighter than other stars because it is closer to Earth.',
    ],
    prepSentence:
      'The water cycle: evaporation, condensation and precipitation, with a hands-on experiment.',
    guideTitle: 'Math 3 pacing guide',
    guideText:
      'Unit 1 (weeks 1–4): place value and rounding.\nUnit 2 (weeks 5–9): addition and subtraction within 1,000.\nUnit 3 (weeks 10–14): introduction to fractions.',
    ownListName: 'Religion and Health, K to 8',
    ownStandards: [
      'Names the seven sacraments and explains what each one is for',
      'Reads Bible stories and retells them in order, with their message',
      'Gives examples of helping others at school',
      'Shows how to wash hands and says why it matters',
    ],
    routines: '8:00 morning meeting · 10:15 recess · 12:00 lunch',
    newsTitle: 'Field trip to the science museum',
    newsBody:
      'Our grade 4 classes visit the science museum next Friday. Please send a packed lunch and a signed permission slip.',
    noSchoolDay: 'Teacher training day',
    familyEvent: 'Family science night',
    slipTitle: 'Science museum permission slip',
    consentTitle: 'Photos on the school website',
    progressTitle: 'First quarter progress',
    consentDetails:
      'May we share class photos that show your child on the school website and newsletter? Names are never shown with photos. If you say no, your child is left out of shared photos.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      'Hello! We have a dentist appointment on Thursday at 10. Can the morning work be done at home?',
    teacherReply:
      'Thanks for letting me know. I will send the worksheet home on Wednesday; it can come back on Friday.',
    applicant: {
      guardianFirst: 'Laura',
      guardianLast: 'Bennett',
      email: 'laura.bennett@example.com',
      street: '42 Maple Street',
      city: 'Springfield',
      region: 'IL',
      postalCode: '62704',
      country: 'United States',
      childFirst: 'Emma',
      childLast: 'Bennett',
      staffNote: 'Visit scheduled for Tuesday at 9.',
    },
    skillTests: ['Sun and Earth test', 'Shadows check', 'Stars quiz', 'Day and night check'],
    planGoal: 'Explain day and night with a globe and a flashlight',
    outcomeNote: 'The globe and flashlight helped. All three moved up.',
    interest: 'Drawing comics',
    spaceGame: 'Space explorers',
    spaceGameContent:
      'Which planet is closest to the Sun? | *Mercury | Venus | Mars\nWhy do we have day and night? | The Moon moves | *Earth spins | Clouds cover the Sun\nWhat is the Sun? | A planet | *A star | A moon',
    helperQuestion: 'Why is it day here when it is night in Australia?',
    projectAngle: 'a shadow clock for our school garden',
    projectTitle: 'Build a shadow clock',
    courseTitle: 'Fractions in everyday life',
    familyCardTitle: 'Why we have day and night',
    impactTitle: 'Fall attendance report',
    pilotName: 'Winter pilot',
    growthGoal: 'Use wait time after each question',
    growthWentWell: 'The globe demo kept everyone curious, and more hands went up when I waited.',
    shareSummary: 'Ready to use in grade 4 and 5 science.',
    needs: [
      'Extra time on tests; questions read aloud',
      'Preferential seating',
      'Short breaks every 20 minutes',
    ],
  },
  es: {
    schoolName: 'Escuela Elemental Riverside',
    className: 'Ciencias 4',
    quizTitle: 'Prueba del espacio',
    quizQuestions: [
      'Al amanecer, un árbol tiene una sombra larga. ¿Cuándo es más corta: al mediodía o al atardecer?',
      'Verdadero o falso: el Sol se ve más brillante que otras estrellas porque está más cerca de la Tierra.',
    ],
    prepSentence:
      'El ciclo del agua: evaporación, condensación y precipitación, con un experimento práctico.',
    guideTitle: 'Guía de secuencia de Matemáticas 3',
    guideText:
      'Unidad 1 (semanas 1–4): valor posicional y redondeo.\nUnidad 2 (semanas 5–9): suma y resta hasta 1,000.\nUnidad 3 (semanas 10–14): introducción a las fracciones.',
    ownListName: 'Religión y Salud, K a 8',
    ownStandards: [
      'Nombra los siete sacramentos y explica para qué es cada uno',
      'Lee relatos bíblicos y los cuenta en orden, con su mensaje',
      'Da ejemplos de cómo ayudar al prójimo en la escuela',
      'Muestra cómo lavarse las manos y dice por qué es importante',
    ],
    routines: '8:00 reunión de la mañana · 10:15 recreo · 12:00 almuerzo',
    newsTitle: 'Excursión al museo de ciencias',
    newsBody:
      'Las clases de 4.º grado visitarán el museo de ciencias el próximo viernes. Por favor, envíen un almuerzo y el permiso firmado.',
    noSchoolDay: 'Día de capacitación docente',
    familyEvent: 'Noche de ciencias en familia',
    slipTitle: 'Permiso para el museo de ciencias',
    consentTitle: 'Fotos en la página de la escuela',
    progressTitle: 'Progreso del primer trimestre',
    consentDetails:
      '¿Podemos compartir fotos de la clase en las que aparece su hijo o hija en la página web y el boletín de la escuela? Nunca se muestran nombres con las fotos. Si dice que no, su hijo o hija no aparecerá en las fotos que se compartan.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      '¡Hola! Tenemos cita con el dentista el jueves a las 10. ¿Se puede hacer en casa el trabajo de la mañana?',
    teacherReply:
      'Gracias por avisarme. Enviaré la hoja de trabajo a casa el miércoles; pueden devolverla el viernes.',
    applicant: {
      guardianFirst: 'María',
      guardianLast: 'Rivera',
      email: 'maria.rivera@example.com',
      street: 'Calle Luna 12',
      city: 'San Juan',
      region: 'PR',
      postalCode: '00901',
      country: 'Puerto Rico',
      childFirst: 'Luna',
      childLast: 'Rivera',
      staffNote: 'Visita programada para el martes a las 9.',
    },
    skillTests: [
      'Prueba del Sol y la Tierra',
      'Repaso de sombras',
      'Prueba de estrellas',
      'Repaso del día y la noche',
    ],
    planGoal: 'Explicar el día y la noche con un globo terráqueo y una linterna',
    outcomeNote: 'El globo y la linterna ayudaron. Los tres mejoraron.',
    interest: 'Dibujar cómics',
    spaceGame: 'Exploradores del espacio',
    spaceGameContent:
      '¿Qué planeta está más cerca del Sol? | *Mercurio | Venus | Marte\n¿Por qué hay día y noche? | La Luna se mueve | *La Tierra gira | Las nubes tapan el Sol\n¿Qué es el Sol? | Un planeta | *Una estrella | Una luna',
    helperQuestion: '¿Por qué es de día aquí cuando es de noche en Australia?',
    projectAngle: 'un reloj de sombra para el huerto de la escuela',
    projectTitle: 'Construye un reloj de sombra',
    courseTitle: 'Fracciones en la vida diaria',
    familyCardTitle: 'Por qué hay día y noche',
    impactTitle: 'Informe de asistencia de otoño',
    pilotName: 'Piloto de invierno',
    growthGoal: 'Dar tiempo de espera tras cada pregunta',
    growthWentWell:
      'La demostración con el globo despertó la curiosidad, y se levantaron más manos cuando esperé.',
    shareSummary: 'Listo para usar en ciencias de 4.º y 5.º grado.',
    needs: [
      'Tiempo adicional en pruebas; lectura en voz alta de las preguntas',
      'Ubicación preferencial en el salón',
      'Pausas cortas cada 20 minutos',
    ],
  },
  fr: {
    schoolName: 'École Riverside',
    className: 'Sciences CM1',
    quizTitle: 'Quiz sur l’espace',
    quizQuestions: [
      'Au lever du soleil, un arbre a une longue ombre. Quand est-elle la plus courte : à midi ou au soir ?',
      'Vrai ou faux : le Soleil paraît plus brillant que les autres étoiles car il est plus près de la Terre.',
    ],
    prepSentence:
      'Le cycle de l’eau : évaporation, condensation et précipitations, avec une expérience pratique.',
    guideTitle: 'Progression de maths CE2',
    guideText:
      'Unité 1 (semaines 1–4) : valeur de position et arrondis.\nUnité 2 (semaines 5–9) : addition et soustraction jusqu’à 1 000.\nUnité 3 (semaines 10–14) : introduction aux fractions.',
    ownListName: 'Religion et santé, K à 8',
    ownStandards: [
      'Nomme les sept sacrements et explique à quoi sert chacun',
      'Lit des récits bibliques et les raconte dans l’ordre, avec leur message',
      'Donne des exemples d’entraide à l’école',
      'Montre comment se laver les mains et dit pourquoi c’est important',
    ],
    routines: '8 h 00 accueil · 10 h 15 récréation · 12 h 00 déjeuner',
    newsTitle: 'Sortie au musée des sciences',
    newsBody:
      'Les classes de CM1 visitent le musée des sciences vendredi prochain. Merci de prévoir un pique-nique et l’autorisation signée.',
    noSchoolDay: 'Journée pédagogique',
    familyEvent: 'Soirée des sciences en famille',
    slipTitle: 'Autorisation pour le musée des sciences',
    consentTitle: 'Photos sur le site de l’école',
    progressTitle: 'Progrès du premier trimestre',
    consentDetails:
      'Pouvons-nous publier des photos de classe où apparaît votre enfant sur le site et dans la lettre d’information de l’école ? Les noms ne sont jamais indiqués avec les photos. Si vous refusez, votre enfant n’apparaîtra pas sur les photos publiées.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      'Bonjour ! Nous avons rendez-vous chez le dentiste jeudi à 10 h. Le travail du matin peut-il être fait à la maison ?',
    teacherReply:
      'Merci de me prévenir. J’enverrai la fiche à la maison mercredi ; elle pourra revenir vendredi.',
    applicant: {
      guardianFirst: 'Claire',
      guardianLast: 'Martin',
      email: 'claire.martin@example.com',
      street: '12 rue des Lilas',
      city: 'Lyon',
      region: 'Rhône',
      postalCode: '69003',
      country: 'France',
      childFirst: 'Léa',
      childLast: 'Martin',
      staffNote: 'Visite prévue mardi à 9 h.',
    },
    skillTests: [
      'Test Soleil et Terre',
      'Contrôle sur les ombres',
      'Quiz sur les étoiles',
      'Contrôle jour et nuit',
    ],
    planGoal: 'Expliquer le jour et la nuit avec un globe et une lampe de poche',
    outcomeNote: 'Le globe et la lampe ont aidé. Les trois élèves ont progressé.',
    interest: 'Dessiner des BD',
    spaceGame: 'Explorateurs de l’espace',
    spaceGameContent:
      'Quelle planète est la plus proche du Soleil ? | *Mercure | Vénus | Mars\nPourquoi y a-t-il le jour et la nuit ? | La Lune bouge | *La Terre tourne sur elle-même | Les nuages cachent le Soleil\nQu’est-ce que le Soleil ? | Une planète | *Une étoile | Une lune',
    helperQuestion: 'Pourquoi fait-il jour ici quand il fait nuit en Australie ?',
    projectAngle: 'un cadran solaire pour le jardin de l’école',
    projectTitle: 'Construire un cadran solaire',
    courseTitle: 'Les fractions au quotidien',
    familyCardTitle: 'Pourquoi il y a le jour et la nuit',
    impactTitle: 'Rapport d’assiduité de l’automne',
    pilotName: 'Pilote d’hiver',
    growthGoal: 'Laisser un temps d’attente après chaque question',
    growthWentWell:
      'La démonstration avec le globe a éveillé la curiosité, et plus de mains se sont levées quand j’ai attendu.',
    shareSummary: 'Prêt à l’emploi en sciences, en CM1 et CM2.',
    needs: [
      'Temps supplémentaire aux évaluations ; lecture des questions à voix haute',
      'Place près du tableau',
      'Courtes pauses toutes les 20 minutes',
    ],
  },
  pt: {
    schoolName: 'Escola Riverside',
    className: 'Ciências 4',
    quizTitle: 'Quiz do espaço',
    quizQuestions: [
      'Ao nascer do sol, uma árvore tem sombra longa. Quando ela é mais curta: ao meio-dia ou no fim da tarde?',
      'Verdadeiro ou falso: o Sol parece mais brilhante que outras estrelas porque está mais perto da Terra.',
    ],
    prepSentence:
      'O ciclo da água: evaporação, condensação e precipitação, com um experimento prático.',
    guideTitle: 'Guia de sequência de Matemática 3',
    guideText:
      'Unidade 1 (semanas 1–4): valor posicional e arredondamento.\nUnidade 2 (semanas 5–9): adição e subtração até 1.000.\nUnidade 3 (semanas 10–14): introdução às frações.',
    ownListName: 'Religião e Saúde, K a 8',
    ownStandards: [
      'Nomeia os sete sacramentos e explica para que serve cada um',
      'Lê histórias bíblicas e as reconta em ordem, com sua mensagem',
      'Dá exemplos de como ajudar o próximo na escola',
      'Mostra como lavar as mãos e diz por que é importante',
    ],
    routines: '8h00 roda da manhã · 10h15 recreio · 12h00 almoço',
    newsTitle: 'Passeio ao museu de ciências',
    newsBody:
      'As turmas do 4.º ano visitam o museu de ciências na próxima sexta-feira. Enviem um lanche e a autorização assinada.',
    noSchoolDay: 'Dia de formação de professores',
    familyEvent: 'Noite de ciências em família',
    slipTitle: 'Autorização para o museu de ciências',
    consentTitle: 'Fotos no site da escola',
    progressTitle: 'Progresso do primeiro bimestre',
    consentDetails:
      'Podemos compartilhar fotos da turma em que seu filho ou filha aparece no site e no boletim da escola? Os nomes nunca aparecem com as fotos. Se você disser não, seu filho ou filha ficará de fora das fotos compartilhadas.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      'Olá! Temos dentista na quinta às 10h. As atividades da manhã podem ser feitas em casa?',
    teacherReply:
      'Obrigado por avisar. Vou mandar a folha de atividades para casa na quarta; ela pode voltar na sexta.',
    applicant: {
      guardianFirst: 'Ana',
      guardianLast: 'Souza',
      email: 'ana.souza@example.com',
      street: 'Rua das Flores, 12',
      city: 'Lisboa',
      region: 'Lisboa',
      postalCode: '1100-148',
      country: 'Portugal',
      childFirst: 'Beatriz',
      childLast: 'Souza',
      staffNote: 'Visita marcada para terça às 9h.',
    },
    skillTests: [
      'Teste do Sol e da Terra',
      'Revisão das sombras',
      'Quiz das estrelas',
      'Revisão de dia e noite',
    ],
    planGoal: 'Explicar o dia e a noite com um globo e uma lanterna',
    outcomeNote: 'O globo e a lanterna ajudaram. Os três avançaram.',
    interest: 'Desenhar quadrinhos',
    spaceGame: 'Exploradores do espaço',
    spaceGameContent:
      'Qual planeta está mais perto do Sol? | *Mercúrio | Vênus | Marte\nPor que existem o dia e a noite? | A Lua se move | *A Terra gira | As nuvens cobrem o Sol\nO que é o Sol? | Um planeta | *Uma estrela | Uma lua',
    helperQuestion: 'Por que é dia aqui quando é noite na Austrália?',
    projectAngle: 'um relógio de sol para a horta da escola',
    projectTitle: 'Construa um relógio de sol',
    courseTitle: 'Frações no dia a dia',
    familyCardTitle: 'Por que existem o dia e a noite',
    impactTitle: 'Relatório de frequência do outono',
    pilotName: 'Piloto de inverno',
    growthGoal: 'Dar tempo de espera após cada pergunta',
    growthWentWell:
      'A demonstração com o globo despertou a curiosidade, e mais mãos se levantaram quando esperei.',
    shareSummary: 'Pronto para usar em ciências do 4.º e 5.º ano.',
    needs: [
      'Tempo extra nas provas; leitura das perguntas em voz alta',
      'Lugar preferencial na sala',
      'Pausas curtas a cada 20 minutos',
    ],
  },
  de: {
    schoolName: 'Grundschule Riverside',
    className: 'Sachkunde 4',
    quizTitle: 'Weltraum-Quiz',
    quizQuestions: [
      'Bei Sonnenaufgang hat ein Baum einen langen Schatten. Wann ist er am kürzesten: mittags oder abends?',
      'Richtig oder falsch: Die Sonne wirkt heller als andere Sterne, weil sie der Erde näher ist.',
    ],
    prepSentence:
      'Der Wasserkreislauf: Verdunstung, Kondensation und Niederschlag, mit einem Experiment zum Mitmachen.',
    guideTitle: 'Stoffverteilungsplan Mathe 3',
    guideText:
      'Einheit 1 (Wochen 1–4): Stellenwerte und Runden.\nEinheit 2 (Wochen 5–9): Addition und Subtraktion bis 1000.\nEinheit 3 (Wochen 10–14): Einführung in Brüche.',
    ownListName: 'Religion und Gesundheit, K bis 8',
    ownStandards: [
      'Nennt die sieben Sakramente und erklärt, wozu jedes dient',
      'Liest biblische Geschichten und erzählt sie der Reihe nach mit ihrer Botschaft',
      'Nennt Beispiele, wie man anderen in der Schule hilft',
      'Zeigt, wie man sich die Hände wäscht, und sagt, warum es wichtig ist',
    ],
    routines: '8:00 Morgenkreis · 10:15 Pause · 12:00 Mittagessen',
    newsTitle: 'Ausflug ins Wissenschaftsmuseum',
    newsBody:
      'Die 4. Klassen besuchen nächsten Freitag das Wissenschaftsmuseum. Bitte geben Sie ein Lunchpaket und die unterschriebene Einverständniserklärung mit.',
    noSchoolDay: 'Fortbildungstag',
    familyEvent: 'Familien-Wissenschaftsabend',
    slipTitle: 'Einverständniserklärung Wissenschaftsmuseum',
    consentTitle: 'Fotos auf der Schulwebsite',
    progressTitle: 'Fortschritt im ersten Quartal',
    consentDetails:
      'Dürfen wir Klassenfotos, auf denen Ihr Kind zu sehen ist, auf der Schulwebsite und im Newsletter zeigen? Namen werden nie zu Fotos genannt. Wenn Sie Nein sagen, ist Ihr Kind auf veröffentlichten Fotos nicht zu sehen.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      'Hallo! Wir haben am Donnerstag um 10 Uhr einen Zahnarzttermin. Können die Aufgaben vom Vormittag zu Hause erledigt werden?',
    teacherReply:
      'Danke für die Nachricht. Ich gebe das Arbeitsblatt am Mittwoch mit; es kann am Freitag zurückkommen.',
    applicant: {
      guardianFirst: 'Julia',
      guardianLast: 'Schneider',
      email: 'julia.schneider@example.com',
      street: 'Lindenstraße 12',
      city: 'München',
      region: 'Bayern',
      postalCode: '80331',
      country: 'Deutschland',
      childFirst: 'Mia',
      childLast: 'Schneider',
      staffNote: 'Besuch am Dienstag um 9 Uhr vereinbart.',
    },
    skillTests: [
      'Test Sonne und Erde',
      'Kurztest Schatten',
      'Quiz zu Sternen',
      'Kurztest Tag und Nacht',
    ],
    planGoal: 'Tag und Nacht mit einem Globus und einer Taschenlampe erklären',
    outcomeNote: 'Globus und Taschenlampe haben geholfen. Alle drei haben sich verbessert.',
    interest: 'Comics zeichnen',
    spaceGame: 'Weltraumforscher',
    spaceGameContent:
      'Welcher Planet ist der Sonne am nächsten? | *Merkur | Venus | Mars\nWarum gibt es Tag und Nacht? | Der Mond bewegt sich | *Die Erde dreht sich | Wolken verdecken die Sonne\nWas ist die Sonne? | Ein Planet | *Ein Stern | Ein Mond',
    helperQuestion: 'Warum ist es hier Tag, wenn in Australien Nacht ist?',
    projectAngle: 'eine Schattenuhr für unseren Schulgarten',
    projectTitle: 'Baut eine Schattenuhr',
    courseTitle: 'Brüche im Alltag',
    familyCardTitle: 'Warum es Tag und Nacht gibt',
    impactTitle: 'Anwesenheitsbericht Herbst',
    pilotName: 'Winterpilot',
    growthGoal: 'Nach jeder Frage Wartezeit geben',
    growthWentWell:
      'Die Vorführung mit dem Globus hat alle neugierig gemacht, und als ich gewartet habe, meldeten sich mehr Kinder.',
    shareSummary: 'Sofort einsetzbar im Sachunterricht der Klassen 4 und 5.',
    needs: [
      'Mehr Zeit bei Tests; Fragen werden vorgelesen',
      'Sitzplatz vorne',
      'Kurze Pausen alle 20 Minuten',
    ],
  },
  it: {
    schoolName: 'Scuola Primaria Riverside',
    className: 'Scienze 4',
    quizTitle: 'Quiz sullo spazio',
    quizQuestions: [
      'All’alba un albero ha un’ombra lunga. Quando è più corta: a mezzogiorno o al tramonto?',
      'Vero o falso: il Sole appare più luminoso delle altre stelle perché è più vicino alla Terra.',
    ],
    prepSentence:
      'Il ciclo dell’acqua: evaporazione, condensazione e precipitazioni, con un esperimento pratico.',
    guideTitle: 'Programmazione di matematica 3',
    guideText:
      'Unità 1 (settimane 1–4): valore posizionale e arrotondamento.\nUnità 2 (settimane 5–9): addizione e sottrazione entro 1000.\nUnità 3 (settimane 10–14): introduzione alle frazioni.',
    ownListName: 'Religione e Salute, K a 8',
    ownStandards: [
      'Nomina i sette sacramenti e spiega a che cosa serve ciascuno',
      'Legge racconti biblici e li racconta in ordine, con il loro messaggio',
      'Fa esempi di come aiutare gli altri a scuola',
      'Mostra come lavarsi le mani e dice perché è importante',
    ],
    routines: '8:00 accoglienza · 10:15 ricreazione · 12:00 pranzo',
    newsTitle: 'Gita al museo della scienza',
    newsBody:
      'Le classi quarte visitano il museo della scienza venerdì prossimo. Vi chiediamo un pranzo al sacco e l’autorizzazione firmata.',
    noSchoolDay: 'Giornata di formazione docenti',
    familyEvent: 'Serata della scienza in famiglia',
    slipTitle: 'Autorizzazione per il museo della scienza',
    consentTitle: 'Foto sul sito della scuola',
    progressTitle: 'Progressi del primo trimestre',
    consentDetails:
      'Possiamo pubblicare sul sito e nella newsletter della scuola foto di classe in cui compare Suo figlio o Sua figlia? I nomi non vengono mai indicati con le foto. Se risponde di no, Suo figlio o Sua figlia non comparirà nelle foto pubblicate.',
    parentName: 'Laura Ortiz',
    familyQuestion:
      'Buongiorno! Abbiamo il dentista giovedì alle 10. Il lavoro della mattina si può fare a casa?',
    teacherReply:
      'Grazie per avermi avvisato. Manderò la scheda a casa mercoledì; potrà tornare venerdì.',
    applicant: {
      guardianFirst: 'Giulia',
      guardianLast: 'Rossi',
      email: 'giulia.rossi@example.com',
      street: 'Via Roma 12',
      city: 'Milano',
      region: 'Lombardia',
      postalCode: '20121',
      country: 'Italia',
      childFirst: 'Sofia',
      childLast: 'Rossi',
      staffNote: 'Visita fissata per martedì alle 9.',
    },
    skillTests: [
      'Verifica Sole e Terra',
      'Ripasso sulle ombre',
      'Quiz sulle stelle',
      'Ripasso giorno e notte',
    ],
    planGoal: 'Spiegare il giorno e la notte con un mappamondo e una torcia',
    outcomeNote: 'Il mappamondo e la torcia hanno aiutato. Tutti e tre sono migliorati.',
    interest: 'Disegnare fumetti',
    spaceGame: 'Esploratori dello spazio',
    spaceGameContent:
      'Quale pianeta è più vicino al Sole? | *Mercurio | Venere | Marte\nPerché ci sono il giorno e la notte? | La Luna si muove | *La Terra ruota | Le nuvole coprono il Sole\nChe cos’è il Sole? | Un pianeta | *Una stella | Una luna',
    helperQuestion: 'Perché qui è giorno quando in Australia è notte?',
    projectAngle: 'una meridiana per l’orto della scuola',
    projectTitle: 'Costruiamo una meridiana',
    courseTitle: 'Le frazioni nella vita di ogni giorno',
    familyCardTitle: 'Perché ci sono il giorno e la notte',
    impactTitle: 'Rapporto sulle presenze d’autunno',
    pilotName: 'Progetto pilota invernale',
    growthGoal: 'Lasciare tempo di attesa dopo ogni domanda',
    growthWentWell:
      'La dimostrazione con il mappamondo ha incuriosito tutti, e quando ho aspettato si sono alzate più mani.',
    shareSummary: 'Pronto da usare in scienze in quarta e quinta.',
    needs: [
      'Tempo aggiuntivo nelle verifiche; domande lette ad alta voce',
      'Posto in prima fila',
      'Brevi pause ogni 20 minuti',
    ],
  },
  zh: {
    schoolName: '河畔小学',
    className: '四年级科学',
    quizTitle: '太空小测验',
    quizQuestions: [
      'At sunrise a tree has a long shadow. When is its shadow shortest: at noon or at sunset?',
      'True or false: the Sun looks brighter than other stars because it is closer to Earth.',
    ],
    prepSentence: '水循环：蒸发、凝结和降水，并配一个动手实验。',
    guideTitle: '三年级数学进度表',
    guideText:
      '第 1 单元（第 1–4 周）：位值与四舍五入。\n第 2 单元（第 5–9 周）：1000 以内的加减法。\n第 3 单元（第 10–14 周）：分数初步。',
    ownListName: '宗教与健康，K 至 8 年级',
    ownStandards: [
      '说出七件圣事，并解释每一件的意义',
      '阅读圣经故事，按顺序复述并说明其寓意',
      '举例说明在学校如何帮助他人',
      '演示如何洗手，并说明为什么重要',
    ],
    routines: '8:00 晨会 · 10:15 课间休息 · 12:00 午餐',
    newsTitle: '参观科学博物馆',
    newsBody: '四年级的班级将在下周五参观科学博物馆。请为孩子准备午餐，并交回签好字的家长同意书。',
    noSchoolDay: '教师培训日',
    familyEvent: '家庭科学之夜',
    slipTitle: '科学博物馆参观同意书',
    consentTitle: '学校网站上的照片',
    progressTitle: '第一季度进度',
    consentDetails:
      '我们可以在学校网站和简报上分享有您孩子出现的班级照片吗？照片旁从不显示姓名。如果您不同意，您的孩子将不会出现在分享的照片中。',
    parentName: '劳拉·奥尔蒂斯',
    familyQuestion: '您好！我们星期四上午 10 点要去看牙医。上午的功课可以在家完成吗？',
    teacherReply: '谢谢告知。我星期三会把练习单带回家，星期五交回来就可以。',
    applicant: {
      guardianFirst: '丽',
      guardianLast: '王',
      email: 'wang.li@example.com',
      street: '人民路 12 号',
      city: '上海',
      region: '上海',
      postalCode: '200000',
      country: '中国',
      childFirst: '小雨',
      childLast: '王',
      staffNote: '已约好星期二上午 9 点参观。',
    },
    skillTests: ['太阳与地球测验', '影子小测', '恒星测验', '昼夜复习小测'],
    planGoal: '用地球仪和手电筒讲解昼夜变化',
    outcomeNote: '地球仪和手电筒很有帮助，三位学生都进步了。',
    interest: '画漫画',
    spaceGame: '太空探险家',
    spaceGameContent:
      '哪颗行星离太阳最近？ | *水星 | 金星 | 火星\n为什么会有白天和黑夜？ | 月亮在移动 | *地球在自转 | 云遮住了太阳\n太阳是什么？ | 行星 | *恒星 | 卫星',
    helperQuestion: '为什么我们这里是白天时，澳大利亚是黑夜？',
    projectAngle: '为学校花园做一个影子钟',
    projectTitle: '制作影子钟',
    courseTitle: '生活中的分数',
    familyCardTitle: '为什么会有白天和黑夜',
    impactTitle: '秋季出勤报告',
    pilotName: '冬季试点',
    growthGoal: '每次提问后留出等待时间',
    growthWentWell: '用地球仪演示时大家都很好奇，我多等一会儿后，举手的人更多了。',
    shareSummary: '可直接用于四、五年级科学课。',
    needs: ['考试延长时间；题目朗读', '优先座位', '每 20 分钟短暂休息'],
  },
};
