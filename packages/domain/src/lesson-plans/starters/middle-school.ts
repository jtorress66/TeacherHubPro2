import type { StarterTemplate } from '../starter-templates.ts';
import { progression } from './progression.ts';

// Grades 6 to 8. (The scientific method starter, also 6–8, is in original.ts.)

const ratios: StarterTemplate = {
  id: 'ratios-and-proportions',
  subject: 'math',
  grades: ['7'],
  standards: ['CCSS.Math.Content.7.RP.A.2', 'CCSS.Math.Content.7.RP.A.3'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Ratios and Proportional Relationships',
      description: 'Unit rates, tables, graphs and percent problems from everyday life.',
      objective:
        'Students recognize proportional relationships in tables and graphs, find the constant of proportionality, and solve multistep ratio and percent problems.',
      skills: [
        'Unit rates',
        'Constant of proportionality',
        'Graphs through the origin',
        'Percent problems',
      ],
      days: [
        ['Ratios and rates', 'Recipe and price tags: find the unit rate (price per item).'],
        [
          'Proportional tables',
          'Is y/x always the same? That value is k.\n\n| Hours | Earnings ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        ['Graphs', 'Graph the table; a proportional graph is a straight line through (0, 0).'],
        ['Percent problems', 'Tax, tip and discount: a $40 shirt is 25% off. What do you pay?'],
        [
          'Best buy',
          'Compare two offers and justify the better deal: The better deal is ___ because ___',
        ],
      ],
    },
    es: {
      name: 'Razones y relaciones proporcionales',
      description: 'Tasas unitarias, tablas, gráficas y problemas de porcentaje de la vida diaria.',
      objective:
        'Los estudiantes reconocen relaciones proporcionales en tablas y gráficas, hallan la constante de proporcionalidad y resuelven problemas de varios pasos con razones y porcentajes.',
      skills: [
        'Tasas unitarias',
        'Constante de proporcionalidad',
        'Gráficas que pasan por el origen',
        'Problemas de porcentaje',
      ],
      days: [
        [
          'Razones y tasas',
          'Recetas y etiquetas de precio: hallar la tasa unitaria (precio por artículo).',
        ],
        [
          'Tablas proporcionales',
          '¿Es y/x siempre igual? Ese valor es k.\n\n| Horas | Ganancia ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        [
          'Gráficas',
          'Graficar la tabla; una gráfica proporcional es una recta que pasa por (0, 0).',
        ],
        [
          'Problemas de porcentaje',
          'Impuesto, propina y descuento: una camisa de $40 tiene 25 % de descuento. ¿Cuánto pagas?',
        ],
        [
          'La mejor compra',
          'Comparar dos ofertas y justificar la mejor: La mejor oferta es ___ porque ___',
        ],
      ],
    },
    fr: {
      name: 'Rapports et proportionnalité',
      description: 'Taux unitaires, tableaux, graphiques et pourcentages de la vie courante.',
      objective:
        'Les élèves reconnaissent des situations de proportionnalité dans des tableaux et des graphiques, trouvent le coefficient de proportionnalité et résolvent des problèmes à plusieurs étapes avec des rapports et des pourcentages.',
      skills: [
        'Taux unitaires',
        'Coefficient de proportionnalité',
        'Droites passant par l’origine',
        'Pourcentages',
      ],
      days: [
        ['Rapports et taux', 'Recettes et étiquettes de prix : trouver le prix unitaire.'],
        [
          'Tableaux de proportionnalité',
          'Le quotient y/x est-il toujours le même ? Cette valeur est k.\n\n| Heures | Gain ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        [
          'Graphiques',
          'Représenter le tableau ; une situation proportionnelle donne une droite passant par (0, 0).',
        ],
        [
          'Pourcentages',
          'Taxe, pourboire et remise : un t-shirt à 40 $ est soldé à 25 %. Combien paie-t-on ?',
        ],
        [
          'Le meilleur achat',
          'Comparer deux offres et justifier la meilleure : La meilleure offre est ___ parce que ___',
        ],
      ],
    },
    pt: {
      name: 'Razões e relações proporcionais',
      description: 'Taxas unitárias, tabelas, gráficos e porcentagens do dia a dia.',
      objective:
        'Os alunos reconhecem relações proporcionais em tabelas e gráficos, encontram a constante de proporcionalidade e resolvem problemas de várias etapas com razões e porcentagens.',
      skills: [
        'Taxas unitárias',
        'Constante de proporcionalidade',
        'Gráficos pela origem',
        'Problemas de porcentagem',
      ],
      days: [
        [
          'Razões e taxas',
          'Receitas e etiquetas de preço: encontrar a taxa unitária (preço por item).',
        ],
        [
          'Tabelas proporcionais',
          'y/x é sempre igual? Esse valor é k.\n\n| Horas | Ganho ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        [
          'Gráficos',
          'Fazer o gráfico da tabela; um gráfico proporcional é uma reta que passa por (0, 0).',
        ],
        [
          'Porcentagem',
          'Imposto, gorjeta e desconto: uma camisa de $40 tem 25% de desconto. Quanto você paga?',
        ],
        [
          'A melhor compra',
          'Comparar duas ofertas e justificar a melhor: A melhor oferta é ___ porque ___',
        ],
      ],
    },
    de: {
      name: 'Verhältnisse und proportionale Zuordnungen',
      description: 'Einheitspreise, Tabellen, Graphen und Prozentrechnung aus dem Alltag.',
      objective:
        'Die Schülerinnen und Schüler erkennen proportionale Zuordnungen in Tabellen und Graphen, bestimmen den Proportionalitätsfaktor und lösen mehrschrittige Aufgaben mit Verhältnissen und Prozenten.',
      skills: ['Einheitsraten', 'Proportionalitätsfaktor', 'Ursprungsgeraden', 'Prozentrechnung'],
      days: [
        ['Verhältnisse und Raten', 'Rezepte und Preisschilder: den Preis pro Stück bestimmen.'],
        [
          'Proportionale Tabellen',
          'Ist y/x immer gleich? Dieser Wert ist k.\n\n| Stunden | Verdienst ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        [
          'Graphen',
          'Die Tabelle zeichnen; eine proportionale Zuordnung ergibt eine Gerade durch (0, 0).',
        ],
        [
          'Prozentrechnung',
          'Steuer, Trinkgeld und Rabatt: Ein Hemd für 40 $ ist 25 % reduziert. Was zahlt man?',
        ],
        [
          'Das beste Angebot',
          'Zwei Angebote vergleichen und das bessere begründen: Das bessere Angebot ist ___, weil ___',
        ],
      ],
    },
    it: {
      name: 'Rapporti e proporzionalità',
      description: 'Tassi unitari, tabelle, grafici e percentuali della vita quotidiana.',
      objective:
        'Gli studenti riconoscono relazioni di proporzionalità in tabelle e grafici, trovano la costante di proporzionalità e risolvono problemi a più passaggi con rapporti e percentuali.',
      skills: [
        'Tassi unitari',
        'Costante di proporzionalità',
        'Rette passanti per l’origine',
        'Problemi con le percentuali',
      ],
      days: [
        ['Rapporti e tassi', 'Ricette ed etichette dei prezzi: trovare il prezzo unitario.'],
        [
          'Tabelle di proporzionalità',
          'Il rapporto y/x è sempre uguale? Quel valore è k.\n\n| Ore | Guadagno ($) |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        [
          'Grafici',
          'Rappresentare la tabella; una proporzionalità diretta è una retta passante per (0, 0).',
        ],
        [
          'Percentuali',
          'Tasse, mancia e sconto: una maglietta da 40 $ è scontata del 25%. Quanto si paga?',
        ],
        [
          'L’acquisto migliore',
          'Confrontare due offerte e motivare la migliore: L’offerta migliore è ___ perché ___',
        ],
      ],
    },
    zh: {
      name: '比和比例关系',
      description: '生活中的单位率、表格、图像和百分数问题。',
      objective: '学生在表格和图像中识别正比例关系，求出比例常数，并解决多步骤的比和百分数问题。',
      skills: ['单位率', '比例常数', '过原点的直线', '百分数问题'],
      days: [
        ['比和率', '食谱和价签：求单价。'],
        [
          '正比例表格',
          'y/x 总是相同吗？这个值就是 k。\n\n| 小时 | 收入（$） |\n|---|---|\n| 1 | 12 |\n| 2 | 24 |\n| 3 | 36 |',
        ],
        ['图像', '把表格画成图像；正比例关系的图像是过 (0, 0) 的直线。'],
        ['百分数问题', '税、小费和折扣：一件 40 美元的衬衫打七五折。要付多少钱？'],
        ['最划算', '比较两种优惠并说明哪个更划算：更划算的是 ___，因为 ___'],
      ],
    },
  },
};

const argumentative: StarterTemplate = {
  id: 'argumentative-writing',
  subject: 'ela',
  grades: ['8'],
  standards: ['CCSS.ELA-Literacy.W.8.1'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Argumentative Writing',
      description:
        'Claim, evidence, counterclaim and rebuttal, from a debatable question to a finished essay.',
      objective:
        'Students write an argument that supports a claim with clear reasons and relevant evidence and acknowledges and answers an opposing claim.',
      skills: [
        'Writing a claim',
        'Choosing credible evidence',
        'Counterclaim and rebuttal',
        'Formal style and transitions',
      ],
      days: [
        [
          'Claims',
          'Fact, opinion or arguable claim? Choose a question: Should school start later?',
        ],
        ['Evidence', 'Find two credible sources; note who wrote them and when.'],
        [
          'The other side',
          'Plan the argument.\n\n| Claim | Evidence | Counterclaim | Rebuttal |\n|---|---|---|---|',
        ],
        ['Drafting', 'Write the essay with transitions (however, as a result) and a formal style.'],
        [
          'Peer review',
          'Partner checklist and conclusion; reflection: My strongest evidence is ___',
        ],
      ],
    },
    es: {
      name: 'Escritura argumentativa',
      description:
        'Tesis, evidencia, contraargumento y refutación: de una pregunta debatible a un ensayo terminado.',
      objective:
        'Los estudiantes escriben un texto argumentativo que apoya una tesis con razones claras y evidencia pertinente, y reconoce y responde a un argumento contrario.',
      skills: [
        'Plantear una tesis',
        'Elegir evidencia confiable',
        'Contraargumento y refutación',
        'Registro formal y conectores',
      ],
      days: [
        [
          'La tesis',
          '¿Hecho, opinión o tesis debatible? Elegir una pregunta: ¿Debería empezar más tarde la escuela?',
        ],
        ['La evidencia', 'Buscar dos fuentes confiables; anotar quién las escribió y cuándo.'],
        [
          'El otro lado',
          'Planificar el argumento.\n\n| Tesis | Evidencia | Contraargumento | Refutación |\n|---|---|---|---|',
        ],
        [
          'El borrador',
          'Escribir el ensayo con conectores (sin embargo, por lo tanto) y en registro formal.',
        ],
        [
          'Revisión entre pares',
          'Lista de cotejo en parejas y conclusión; reflexión: Mi evidencia más fuerte es ___',
        ],
      ],
    },
    fr: {
      name: 'L’écriture argumentative',
      description:
        'Thèse, preuves, contre-argument et réfutation : d’une question discutable à un texte abouti.',
      objective:
        'Les élèves rédigent un texte argumentatif qui défend une thèse avec des raisons claires et des preuves pertinentes, et qui reconnaît et réfute une position opposée.',
      skills: [
        'Formuler une thèse',
        'Choisir des preuves fiables',
        'Contre-argument et réfutation',
        'Registre soutenu et connecteurs',
      ],
      days: [
        [
          'La thèse',
          'Fait, opinion ou thèse discutable ? Choisir une question : L’école devrait-elle commencer plus tard ?',
        ],
        ['Les preuves', 'Trouver deux sources fiables ; noter qui les a écrites et quand.'],
        [
          'L’autre point de vue',
          'Planifier l’argumentation.\n\n| Thèse | Preuve | Contre-argument | Réfutation |\n|---|---|---|---|',
        ],
        [
          'Le brouillon',
          'Rédiger avec des connecteurs (cependant, par conséquent) dans un registre soutenu.',
        ],
        [
          'Relecture entre pairs',
          'Grille de relecture en binôme et conclusion ; bilan : Ma preuve la plus forte est ___',
        ],
      ],
    },
    pt: {
      name: 'Escrita argumentativa',
      description:
        'Tese, evidência, contra-argumento e refutação: de uma pergunta polêmica a um texto final.',
      objective:
        'Os alunos escrevem um texto argumentativo que defende uma tese com razões claras e evidências relevantes, e reconhece e responde a uma posição contrária.',
      skills: [
        'Formular uma tese',
        'Escolher evidências confiáveis',
        'Contra-argumento e refutação',
        'Linguagem formal e conectivos',
      ],
      days: [
        [
          'A tese',
          'Fato, opinião ou tese discutível? Escolher uma pergunta: A escola deveria começar mais tarde?',
        ],
        ['As evidências', 'Encontrar duas fontes confiáveis; anotar quem as escreveu e quando.'],
        [
          'O outro lado',
          'Planejar o argumento.\n\n| Tese | Evidência | Contra-argumento | Refutação |\n|---|---|---|---|',
        ],
        [
          'O rascunho',
          'Escrever o texto com conectivos (no entanto, por isso) e linguagem formal.',
        ],
        [
          'Revisão entre colegas',
          'Lista de verificação em duplas e conclusão; reflexão: Minha evidência mais forte é ___',
        ],
      ],
    },
    de: {
      name: 'Argumentatives Schreiben',
      description:
        'These, Belege, Gegenargument und Widerlegung: von einer strittigen Frage zum fertigen Text.',
      objective:
        'Die Schülerinnen und Schüler schreiben eine Argumentation, die eine These mit klaren Gründen und passenden Belegen stützt und eine Gegenposition aufgreift und widerlegt.',
      skills: [
        'Eine These formulieren',
        'Glaubwürdige Belege wählen',
        'Gegenargument und Widerlegung',
        'Sachlicher Stil und Überleitungen',
      ],
      days: [
        [
          'Thesen',
          'Tatsache, Meinung oder strittige These? Eine Frage wählen: Sollte die Schule später beginnen?',
        ],
        ['Belege', 'Zwei glaubwürdige Quellen finden; notieren, wer sie wann geschrieben hat.'],
        [
          'Die Gegenseite',
          'Die Argumentation planen.\n\n| These | Beleg | Gegenargument | Widerlegung |\n|---|---|---|---|',
        ],
        ['Entwurf', 'Den Text mit Überleitungen (jedoch, folglich) in sachlichem Stil schreiben.'],
        [
          'Peer-Feedback',
          'Checkliste zu zweit und Schluss; Rückblick: Mein stärkster Beleg ist ___',
        ],
      ],
    },
    it: {
      name: 'La scrittura argomentativa',
      description:
        'Tesi, prove, antitesi e confutazione: da una domanda discutibile a un testo finito.',
      objective:
        'Gli studenti scrivono un testo argomentativo che sostiene una tesi con ragioni chiare e prove pertinenti, e riconosce e confuta una posizione contraria.',
      skills: [
        'Formulare una tesi',
        'Scegliere prove affidabili',
        'Antitesi e confutazione',
        'Registro formale e connettivi',
      ],
      days: [
        [
          'La tesi',
          'Fatto, opinione o tesi discutibile? Scegliere una domanda: La scuola dovrebbe iniziare più tardi?',
        ],
        ['Le prove', 'Trovare due fonti affidabili; annotare chi le ha scritte e quando.'],
        [
          'L’altro punto di vista',
          'Pianificare l’argomentazione.\n\n| Tesi | Prova | Antitesi | Confutazione |\n|---|---|---|---|',
        ],
        [
          'La bozza',
          'Scrivere il testo con connettivi (tuttavia, di conseguenza) in registro formale.',
        ],
        [
          'Revisione tra pari',
          'Lista di controllo a coppie e conclusione; riflessione: La mia prova più forte è ___',
        ],
      ],
    },
    zh: {
      name: '议论文写作',
      description: '论点、论据、反方观点和反驳：从一个有争议的问题到一篇完整的议论文。',
      objective: '学生写一篇议论文，用清晰的理由和相关论据支持论点，并承认和回应反方观点。',
      skills: ['提出论点', '选择可信的论据', '反方观点与反驳', '正式语体与过渡词'],
      days: [
        ['论点', '事实、观点还是可争论的论点？选一个问题：学校应该推迟上课时间吗？'],
        ['论据', '找两个可信的来源；记下作者和发表时间。'],
        ['另一方', '规划论证。\n\n| 论点 | 论据 | 反方观点 | 反驳 |\n|---|---|---|---|'],
        ['起草', '用过渡词（然而、因此）以正式语体写作。'],
        ['同伴互评', '两人一组按清单检查并写结尾；反思：我最有力的论据是 ___'],
      ],
    },
  },
};

const ancientCivilizations: StarterTemplate = {
  id: 'ancient-civilizations',
  subject: 'social_studies',
  grades: ['6', '7', '8'],
  standards: [
    'CCSS.ELA-Literacy.RH.6-8.1',
    'CCSS.ELA-Literacy.RH.6-8.2',
    'CCSS.ELA-Literacy.RH.6-8.6',
  ],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Ancient Civilizations Through Primary Sources',
      description: 'Learn about Mesopotamia, Egypt and Greece from what their people left behind.',
      objective:
        'Students cite evidence from primary and secondary sources, state a source’s central idea, and identify the author’s point of view.',
      skills: ['Primary and secondary sources', 'Citing evidence', 'Central idea', 'Point of view'],
      days: [
        [
          'What is a primary source?',
          'Sort sources: a law code, a tomb painting, a textbook page, a Greek vase.',
        ],
        [
          'Reading a law code',
          'Read translated laws from the Code of Hammurabi; cite what they show about daily life.',
        ],
        [
          'Source analysis',
          'Analyze one source.\n\n| Source | Who made it | When | What it tells us |\n|---|---|---|---|',
        ],
        [
          'Point of view',
          'Compare what the Greek historian Herodotus wrote about Egypt with an Egyptian source.',
        ],
        ['Museum walk', 'Write a museum label for one artifact: This source shows ___'],
      ],
    },
    es: {
      name: 'Civilizaciones antiguas a través de fuentes primarias',
      description: 'Conocer Mesopotamia, Egipto y Grecia a partir de lo que dejaron sus pueblos.',
      objective:
        'Los estudiantes citan evidencia de fuentes primarias y secundarias, expresan la idea central de una fuente e identifican el punto de vista del autor.',
      skills: [
        'Fuentes primarias y secundarias',
        'Citar evidencia',
        'Idea central',
        'Punto de vista',
      ],
      days: [
        [
          '¿Qué es una fuente primaria?',
          'Clasificar fuentes: un código de leyes, una pintura de una tumba, una página de libro de texto, un jarrón griego.',
        ],
        [
          'Leer un código de leyes',
          'Leer leyes traducidas del Código de Hammurabi; citar lo que muestran de la vida diaria.',
        ],
        [
          'Análisis de fuentes',
          'Analizar una fuente.\n\n| Fuente | Quién la hizo | Cuándo | Qué nos dice |\n|---|---|---|---|',
        ],
        [
          'Punto de vista',
          'Comparar lo que escribió sobre Egipto el historiador griego Heródoto con una fuente egipcia.',
        ],
        ['Paseo por el museo', 'Escribir la cédula de museo de un objeto: Esta fuente muestra ___'],
      ],
    },
    fr: {
      name: 'Les civilisations antiques par les sources primaires',
      description:
        'Découvrir la Mésopotamie, l’Égypte et la Grèce à partir de ce que leurs peuples ont laissé.',
      objective:
        'Les élèves citent des preuves tirées de sources primaires et secondaires, énoncent l’idée centrale d’une source et identifient le point de vue de l’auteur.',
      skills: [
        'Sources primaires et secondaires',
        'Citer des preuves',
        'Idée centrale',
        'Point de vue',
      ],
      days: [
        [
          'Qu’est-ce qu’une source primaire ?',
          'Trier des sources : un code de lois, une peinture de tombe, une page de manuel, un vase grec.',
        ],
        [
          'Lire un code de lois',
          'Lire des lois traduites du Code de Hammurabi ; citer ce qu’elles montrent de la vie quotidienne.',
        ],
        [
          'Analyse de source',
          'Analyser une source.\n\n| Source | Auteur | Date | Ce qu’elle nous apprend |\n|---|---|---|---|',
        ],
        [
          'Point de vue',
          'Comparer ce que l’historien grec Hérodote a écrit sur l’Égypte avec une source égyptienne.',
        ],
        ['Visite du musée', 'Rédiger le cartel d’un objet : Cette source montre ___'],
      ],
    },
    pt: {
      name: 'Civilizações antigas por meio de fontes primárias',
      description: 'Conhecer a Mesopotâmia, o Egito e a Grécia pelo que seus povos deixaram.',
      objective:
        'Os alunos citam evidências de fontes primárias e secundárias, enunciam a ideia central de uma fonte e identificam o ponto de vista do autor.',
      skills: [
        'Fontes primárias e secundárias',
        'Citar evidências',
        'Ideia central',
        'Ponto de vista',
      ],
      days: [
        [
          'O que é uma fonte primária?',
          'Classificar fontes: um código de leis, uma pintura de túmulo, uma página de livro didático, um vaso grego.',
        ],
        [
          'Ler um código de leis',
          'Ler leis traduzidas do Código de Hamurabi; citar o que mostram da vida cotidiana.',
        ],
        [
          'Análise de fontes',
          'Analisar uma fonte.\n\n| Fonte | Quem fez | Quando | O que nos diz |\n|---|---|---|---|',
        ],
        [
          'Ponto de vista',
          'Comparar o que o historiador grego Heródoto escreveu sobre o Egito com uma fonte egípcia.',
        ],
        ['Visita ao museu', 'Escrever a etiqueta de museu de um objeto: Esta fonte mostra ___'],
      ],
    },
    de: {
      name: 'Antike Hochkulturen anhand von Primärquellen',
      description:
        'Mesopotamien, Ägypten und Griechenland durch das kennenlernen, was ihre Menschen hinterlassen haben.',
      objective:
        'Die Schülerinnen und Schüler belegen Aussagen mit Primär- und Sekundärquellen, geben die Kernaussage einer Quelle wieder und bestimmen die Sichtweise des Verfassers.',
      skills: ['Primär- und Sekundärquellen', 'Belege anführen', 'Kernaussage', 'Sichtweise'],
      days: [
        [
          'Was ist eine Primärquelle?',
          'Quellen sortieren: ein Gesetzbuch, eine Grabmalerei, eine Schulbuchseite, eine griechische Vase.',
        ],
        [
          'Ein Gesetzbuch lesen',
          'Übersetzte Gesetze aus dem Codex Hammurapi lesen; belegen, was sie über den Alltag zeigen.',
        ],
        [
          'Quellenanalyse',
          'Eine Quelle untersuchen.\n\n| Quelle | Wer hat sie gemacht | Wann | Was sie uns sagt |\n|---|---|---|---|',
        ],
        [
          'Sichtweise',
          'Vergleichen, was der griechische Geschichtsschreiber Herodot über Ägypten schrieb, mit einer ägyptischen Quelle.',
        ],
        [
          'Museumsrundgang',
          'Ein Museumsschild für ein Fundstück schreiben: Diese Quelle zeigt ___',
        ],
      ],
    },
    it: {
      name: 'Le civiltà antiche attraverso le fonti primarie',
      description:
        'Conoscere Mesopotamia, Egitto e Grecia da ciò che i loro popoli hanno lasciato.',
      objective:
        'Gli studenti citano prove da fonti primarie e secondarie, enunciano l’idea centrale di una fonte e individuano il punto di vista dell’autore.',
      skills: ['Fonti primarie e secondarie', 'Citare le prove', 'Idea centrale', 'Punto di vista'],
      days: [
        [
          'Che cos’è una fonte primaria?',
          'Classificare fonti: un codice di leggi, una pittura tombale, una pagina di manuale, un vaso greco.',
        ],
        [
          'Leggere un codice di leggi',
          'Leggere leggi tradotte dal Codice di Hammurabi; citare ciò che mostrano della vita quotidiana.',
        ],
        [
          'Analisi delle fonti',
          'Analizzare una fonte.\n\n| Fonte | Chi l’ha prodotta | Quando | Che cosa ci dice |\n|---|---|---|---|',
        ],
        [
          'Punto di vista',
          'Confrontare ciò che lo storico greco Erodoto scrisse sull’Egitto con una fonte egizia.',
        ],
        [
          'Visita al museo',
          'Scrivere la didascalia museale di un reperto: Questa fonte mostra ___',
        ],
      ],
    },
    zh: {
      name: '通过原始资料认识古代文明',
      description: '从美索不达米亚、埃及和希腊人留下的东西了解这些文明。',
      objective: '学生引用原始资料和二手资料中的证据，说出资料的中心思想，并辨别作者的观点。',
      skills: ['原始资料与二手资料', '引用证据', '中心思想', '观点'],
      days: [
        ['什么是原始资料？', '给资料分类：法典、墓室壁画、教科书的一页、希腊陶瓶。'],
        ['读一部法典', '阅读《汉谟拉比法典》的译文条文；引用它们说明当时的日常生活。'],
        [
          '资料分析',
          '分析一份资料。\n\n| 资料 | 谁制作的 | 什么时候 | 它告诉我们什么 |\n|---|---|---|---|',
        ],
        ['观点', '把希腊历史学家希罗多德对埃及的记载与一份埃及资料进行比较。'],
        ['博物馆参观', '为一件文物写博物馆说明牌：这份资料表明 ___'],
      ],
    },
  },
};

export const middleSchoolStarters: readonly StarterTemplate[] = [
  ratios,
  argumentative,
  ancientCivilizations,
];
