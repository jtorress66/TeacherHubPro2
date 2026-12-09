import type { Locale } from '@thp/i18n';
import type { Applicant } from '../admission-helpers.ts';

/** What the tour's teacher types, in each language, so every screenshot reads naturally. */
export interface TourWords {
  readonly schoolName: string;
  readonly className: string;
  readonly quizTitle: string;
  readonly prepSentence: string;
  readonly guideTitle: string;
  readonly guideText: string;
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
  /** Three students' accommodations, for the imported roster. */
  readonly needs: readonly [string, string, string];
}

export const tourWords: Readonly<Record<Locale, TourWords>> = {
  en: {
    schoolName: 'Riverside Elementary',
    className: 'Science 4',
    quizTitle: 'Space quiz',
    prepSentence:
      'The water cycle: evaporation, condensation and precipitation, with a hands-on experiment.',
    guideTitle: 'Math 3 pacing guide',
    guideText:
      'Unit 1 (weeks 1–4): place value and rounding.\nUnit 2 (weeks 5–9): addition and subtraction within 1,000.\nUnit 3 (weeks 10–14): introduction to fractions.',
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
    prepSentence:
      'El ciclo del agua: evaporación, condensación y precipitación, con un experimento práctico.',
    guideTitle: 'Guía de secuencia de Matemáticas 3',
    guideText:
      'Unidad 1 (semanas 1–4): valor posicional y redondeo.\nUnidad 2 (semanas 5–9): suma y resta hasta 1,000.\nUnidad 3 (semanas 10–14): introducción a las fracciones.',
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
    prepSentence:
      'Le cycle de l’eau : évaporation, condensation et précipitations, avec une expérience pratique.',
    guideTitle: 'Progression de maths CE2',
    guideText:
      'Unité 1 (semaines 1–4) : valeur de position et arrondis.\nUnité 2 (semaines 5–9) : addition et soustraction jusqu’à 1 000.\nUnité 3 (semaines 10–14) : introduction aux fractions.',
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
    prepSentence:
      'O ciclo da água: evaporação, condensação e precipitação, com um experimento prático.',
    guideTitle: 'Guia de sequência de Matemática 3',
    guideText:
      'Unidade 1 (semanas 1–4): valor posicional e arredondamento.\nUnidade 2 (semanas 5–9): adição e subtração até 1.000.\nUnidade 3 (semanas 10–14): introdução às frações.',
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
    prepSentence:
      'Der Wasserkreislauf: Verdunstung, Kondensation und Niederschlag, mit einem Experiment zum Mitmachen.',
    guideTitle: 'Stoffverteilungsplan Mathe 3',
    guideText:
      'Einheit 1 (Wochen 1–4): Stellenwerte und Runden.\nEinheit 2 (Wochen 5–9): Addition und Subtraktion bis 1000.\nEinheit 3 (Wochen 10–14): Einführung in Brüche.',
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
    prepSentence:
      'Il ciclo dell’acqua: evaporazione, condensazione e precipitazioni, con un esperimento pratico.',
    guideTitle: 'Programmazione di matematica 3',
    guideText:
      'Unità 1 (settimane 1–4): valore posizionale e arrotondamento.\nUnità 2 (settimane 5–9): addizione e sottrazione entro 1000.\nUnità 3 (settimane 10–14): introduzione alle frazioni.',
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
    prepSentence: '水循环：蒸发、凝结和降水，并配一个动手实验。',
    guideTitle: '三年级数学进度表',
    guideText:
      '第 1 单元（第 1–4 周）：位值与四舍五入。\n第 2 单元（第 5–9 周）：1000 以内的加减法。\n第 3 单元（第 10–14 周）：分数初步。',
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
    needs: ['考试延长时间；题目朗读', '优先座位', '每 20 分钟短暂休息'],
  },
};
