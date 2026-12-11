import type { StarterTemplate } from '../starter-templates.ts';
import { progression } from './progression.ts';

// Grades 9 to 12.

const linearEquations: StarterTemplate = {
  id: 'linear-equations',
  subject: 'math',
  grades: ['9', '10'],
  standards: [
    'CCSS.Math.Content.HSA-CED.A.2',
    'CCSS.Math.Content.HSA-REI.D.10',
    'CCSS.Math.Content.HSF-IF.C.7a',
  ],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Linear Equations and Their Graphs (Algebra 1)',
      description: 'Write equations for real situations and graph them using slope and intercept.',
      objective:
        'Students write linear equations in two variables to model situations, graph them, and explain what slope and intercept mean.',
      skills: [
        'Slope as a rate of change',
        'Slope-intercept form',
        'Graphing lines',
        'Modeling situations',
      ],
      days: [
        [
          'Rate of change',
          'Phone plan table: what changes each month? Find the rate.\n\n| Months | Cost ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        ['Slope-intercept form', 'Write y = mx + b for the phone plan; name m and b in words.'],
        ['Graphing lines', 'Graph from b and m; check that each point on the line is a solution.'],
        ['Modeling', 'Pairs write an equation for a new situation and compare graphs.'],
        ['Show what you know', 'Quiz: write, graph and interpret. Reflection: The slope means ___'],
      ],
    },
    es: {
      name: 'Ecuaciones lineales y sus gráficas (Álgebra 1)',
      description:
        'Escribir ecuaciones para situaciones reales y graficarlas con la pendiente y el intercepto.',
      objective:
        'Los estudiantes escriben ecuaciones lineales con dos variables para modelar situaciones, las grafican y explican qué significan la pendiente y el intercepto.',
      skills: [
        'La pendiente como razón de cambio',
        'Forma pendiente-intercepto',
        'Graficar rectas',
        'Modelar situaciones',
      ],
      days: [
        [
          'Razón de cambio',
          'Tabla de un plan de teléfono: ¿qué cambia cada mes? Hallar la razón.\n\n| Meses | Costo ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        [
          'Forma pendiente-intercepto',
          'Escribir y = mx + b para el plan; explicar m y b con palabras.',
        ],
        [
          'Graficar rectas',
          'Graficar a partir de b y m; comprobar que cada punto de la recta es una solución.',
        ],
        [
          'Modelar',
          'En parejas, escribir una ecuación para otra situación y comparar las gráficas.',
        ],
        [
          'Demuestra lo que sabes',
          'Prueba corta: escribir, graficar e interpretar. Reflexión: La pendiente significa ___',
        ],
      ],
    },
    fr: {
      name: 'Équations linéaires et leurs représentations graphiques (algèbre 1)',
      description:
        'Écrire des équations pour des situations réelles et les représenter avec la pente et l’ordonnée à l’origine.',
      objective:
        'Les élèves écrivent des équations linéaires à deux variables pour modéliser des situations, les représentent graphiquement et expliquent le sens de la pente et de l’ordonnée à l’origine.',
      skills: [
        'La pente comme taux de variation',
        'La forme y = mx + b',
        'Tracer des droites',
        'Modéliser des situations',
      ],
      days: [
        [
          'Taux de variation',
          'Tableau d’un forfait téléphonique : qu’est-ce qui change chaque mois ? Trouver le taux.\n\n| Mois | Coût ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        [
          'La forme y = mx + b',
          'Écrire y = mx + b pour le forfait ; dire en mots ce que sont m et b.',
        ],
        [
          'Tracer des droites',
          'Tracer à partir de b et m ; vérifier que chaque point de la droite est une solution.',
        ],
        [
          'Modéliser',
          'En binôme, écrire une équation pour une nouvelle situation et comparer les graphiques.',
        ],
        [
          'Montre ce que tu sais',
          'Évaluation : écrire, tracer et interpréter. Bilan : La pente signifie ___',
        ],
      ],
    },
    pt: {
      name: 'Equações lineares e seus gráficos (Álgebra 1)',
      description:
        'Escrever equações para situações reais e representá-las com o coeficiente angular e o linear.',
      objective:
        'Os alunos escrevem equações lineares com duas variáveis para modelar situações, fazem seus gráficos e explicam o que significam o coeficiente angular e o linear.',
      skills: [
        'Coeficiente angular como taxa de variação',
        'A forma y = mx + b',
        'Traçar retas',
        'Modelar situações',
      ],
      days: [
        [
          'Taxa de variação',
          'Tabela de um plano de celular: o que muda a cada mês? Encontrar a taxa.\n\n| Meses | Custo ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        ['A forma y = mx + b', 'Escrever y = mx + b para o plano; explicar m e b com palavras.'],
        [
          'Traçar retas',
          'Traçar a partir de b e m; verificar que cada ponto da reta é uma solução.',
        ],
        [
          'Modelar',
          'Em duplas, escrever uma equação para uma nova situação e comparar os gráficos.',
        ],
        [
          'Mostre o que sabe',
          'Avaliação: escrever, traçar e interpretar. Reflexão: O coeficiente angular significa ___',
        ],
      ],
    },
    de: {
      name: 'Lineare Gleichungen und ihre Graphen (Algebra 1)',
      description:
        'Gleichungen für reale Situationen aufstellen und mit Steigung und y-Achsenabschnitt zeichnen.',
      objective:
        'Die Schülerinnen und Schüler stellen lineare Gleichungen mit zwei Variablen zu Situationen auf, zeichnen sie und erklären, was Steigung und y-Achsenabschnitt bedeuten.',
      skills: [
        'Steigung als Änderungsrate',
        'Die Form y = mx + b',
        'Geraden zeichnen',
        'Situationen modellieren',
      ],
      days: [
        [
          'Änderungsrate',
          'Tabelle eines Handytarifs: Was ändert sich jeden Monat? Die Rate bestimmen.\n\n| Monate | Kosten ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        ['Die Form y = mx + b', 'y = mx + b für den Tarif aufstellen; m und b in Worten erklären.'],
        [
          'Geraden zeichnen',
          'Mit b und m zeichnen; prüfen, dass jeder Punkt der Geraden eine Lösung ist.',
        ],
        [
          'Modellieren',
          'Zu zweit eine Gleichung für eine neue Situation aufstellen und die Graphen vergleichen.',
        ],
        [
          'Zeig, was du kannst',
          'Test: aufstellen, zeichnen, deuten. Rückblick: Die Steigung bedeutet ___',
        ],
      ],
    },
    it: {
      name: 'Equazioni lineari e i loro grafici (Algebra 1)',
      description:
        'Scrivere equazioni per situazioni reali e rappresentarle con pendenza e intercetta.',
      objective:
        'Gli studenti scrivono equazioni lineari in due variabili per modellizzare situazioni, ne tracciano il grafico e spiegano il significato di pendenza e intercetta.',
      skills: [
        'La pendenza come tasso di variazione',
        'La forma y = mx + q',
        'Tracciare rette',
        'Modellizzare situazioni',
      ],
      days: [
        [
          'Tasso di variazione',
          'Tabella di un piano telefonico: che cosa cambia ogni mese? Trovare il tasso.\n\n| Mesi | Costo ($) |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        ['La forma y = mx + q', 'Scrivere y = mx + q per il piano; spiegare m e q a parole.'],
        [
          'Tracciare rette',
          'Tracciare partendo da q e m; verificare che ogni punto della retta sia una soluzione.',
        ],
        [
          'Modellizzare',
          'A coppie, scrivere un’equazione per una nuova situazione e confrontare i grafici.',
        ],
        [
          'Mostra cosa sai',
          'Verifica: scrivere, tracciare e interpretare. Riflessione: La pendenza significa ___',
        ],
      ],
    },
    zh: {
      name: '一次方程及其图像（代数 1）',
      description: '为真实情境列方程，并用斜率和截距画出图像。',
      objective: '学生列出二元一次方程来表示情境，画出图像，并解释斜率和截距的含义。',
      skills: ['斜率即变化率', '斜截式 y = kx + b', '画直线', '建立情境模型'],
      days: [
        [
          '变化率',
          '手机套餐表格：每个月什么在变？求出变化率。\n\n| 月数 | 费用（$） |\n|---|---|\n| 0 | 20 |\n| 1 | 35 |\n| 2 | 50 |',
        ],
        ['斜截式', '为手机套餐写出 y = kx + b；用文字说明 k 和 b。'],
        ['画直线', '根据 b 和 k 画图；检验直线上每个点都是方程的解。'],
        ['建立模型', '两人一组为新情境列方程并比较图像。'],
        ['展示所学', '小测：列方程、画图并解释。反思：斜率表示 ___'],
      ],
    },
  },
};

const theme: StarterTemplate = {
  id: 'theme-in-literature',
  subject: 'ela',
  grades: ['9', '10'],
  standards: ['CCSS.ELA-Literacy.RL.9-10.1', 'CCSS.ELA-Literacy.RL.9-10.2'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Theme in Literature',
      description: 'Move from topic to theme and prove it with strong textual evidence.',
      objective:
        'Students determine a theme of a literary text, analyze how it develops, and support their analysis with strong and thorough textual evidence.',
      skills: [
        'Topic versus theme',
        'Character change',
        'Citing textual evidence',
        'Analytical writing',
      ],
      days: [
        [
          'Topic or theme?',
          'Courage is a topic; “Courage means acting despite fear” is a theme. Sort examples.',
        ],
        ['Tracking change', 'Read a short story; track how the main character changes and why.'],
        [
          'Evidence log',
          'Collect quotations.\n\n| Quotation | What it shows | Link to the theme |\n|---|---|---|',
        ],
        ['Theme statement', 'Write a theme statement and an objective summary of the story.'],
        [
          'Analytical paragraph',
          'Write and peer-review a paragraph: The author develops the theme ___ through ___',
        ],
      ],
    },
    es: {
      name: 'El tema en la literatura',
      description: 'Pasar del asunto al tema y demostrarlo con evidencia sólida del texto.',
      objective:
        'Los estudiantes determinan un tema de un texto literario, analizan cómo se desarrolla y apoyan su análisis con evidencia textual sólida y completa.',
      skills: [
        'Asunto frente a tema',
        'La transformación del personaje',
        'Citar evidencia textual',
        'Escritura analítica',
      ],
      days: [
        [
          '¿Asunto o tema?',
          'La valentía es un asunto; «Ser valiente es actuar a pesar del miedo» es un tema. Clasificar ejemplos.',
        ],
        [
          'Seguir el cambio',
          'Leer un cuento; seguir cómo cambia el personaje principal y por qué.',
        ],
        [
          'Registro de evidencia',
          'Reunir citas.\n\n| Cita | Qué muestra | Relación con el tema |\n|---|---|---|',
        ],
        [
          'El enunciado del tema',
          'Escribir el enunciado del tema y un resumen objetivo del cuento.',
        ],
        [
          'Párrafo analítico',
          'Escribir y revisar en parejas un párrafo: El autor desarrolla el tema ___ mediante ___',
        ],
      ],
    },
    fr: {
      name: 'Le thème en littérature',
      description: 'Passer du sujet au thème et le prouver avec des citations solides.',
      objective:
        'Les élèves dégagent un thème d’un texte littéraire, analysent son développement et appuient leur analyse sur des citations solides et précises.',
      skills: [
        'Sujet ou thème',
        'L’évolution du personnage',
        'Citer le texte',
        'Écriture analytique',
      ],
      days: [
        [
          'Sujet ou thème ?',
          'Le courage est un sujet ; « Le courage, c’est agir malgré la peur » est un thème. Trier des exemples.',
        ],
        [
          'Suivre l’évolution',
          'Lire une nouvelle ; suivre comment et pourquoi le personnage principal change.',
        ],
        [
          'Relevé de citations',
          'Rassembler des citations.\n\n| Citation | Ce qu’elle montre | Lien avec le thème |\n|---|---|---|',
        ],
        ['Énoncer le thème', 'Rédiger l’énoncé du thème et un résumé objectif de la nouvelle.'],
        [
          'Paragraphe d’analyse',
          'Rédiger et faire relire un paragraphe : L’auteur développe le thème ___ grâce à ___',
        ],
      ],
    },
    pt: {
      name: 'O tema na literatura',
      description: 'Passar do assunto ao tema e comprová-lo com evidências sólidas do texto.',
      objective:
        'Os alunos determinam um tema de um texto literário, analisam como ele se desenvolve e sustentam sua análise com evidências textuais sólidas e completas.',
      skills: [
        'Assunto versus tema',
        'A mudança da personagem',
        'Citar evidências do texto',
        'Escrita analítica',
      ],
      days: [
        [
          'Assunto ou tema?',
          'Coragem é um assunto; “Coragem é agir apesar do medo” é um tema. Classificar exemplos.',
        ],
        [
          'Acompanhar a mudança',
          'Ler um conto; acompanhar como e por que a personagem principal muda.',
        ],
        [
          'Registro de evidências',
          'Reunir citações.\n\n| Citação | O que mostra | Ligação com o tema |\n|---|---|---|',
        ],
        ['O enunciado do tema', 'Escrever o enunciado do tema e um resumo objetivo do conto.'],
        [
          'Parágrafo analítico',
          'Escrever e revisar em duplas um parágrafo: O autor desenvolve o tema ___ por meio de ___',
        ],
      ],
    },
    de: {
      name: 'Das Thema eines literarischen Textes',
      description: 'Vom Gegenstand zum Thema gelangen und es mit starken Textbelegen nachweisen.',
      objective:
        'Die Schülerinnen und Schüler bestimmen ein Thema eines literarischen Textes, untersuchen seine Entwicklung und stützen ihre Analyse mit stichhaltigen, gründlichen Textbelegen.',
      skills: [
        'Gegenstand und Thema',
        'Die Entwicklung der Figur',
        'Textbelege zitieren',
        'Analytisches Schreiben',
      ],
      days: [
        [
          'Gegenstand oder Thema?',
          'Mut ist ein Gegenstand; „Mut heißt, trotz Angst zu handeln“ ist ein Thema. Beispiele sortieren.',
        ],
        [
          'Veränderung verfolgen',
          'Eine Kurzgeschichte lesen; verfolgen, wie und warum sich die Hauptfigur verändert.',
        ],
        [
          'Belegsammlung',
          'Zitate sammeln.\n\n| Zitat | Was es zeigt | Bezug zum Thema |\n|---|---|---|',
        ],
        [
          'Themensatz',
          'Einen Themensatz und eine sachliche Zusammenfassung der Geschichte schreiben.',
        ],
        [
          'Analytischer Absatz',
          'Einen Absatz schreiben und gegenseitig prüfen: Der Autor entwickelt das Thema ___ durch ___',
        ],
      ],
    },
    it: {
      name: 'Il tema in letteratura',
      description: 'Passare dall’argomento al tema e dimostrarlo con solide prove testuali.',
      objective:
        'Gli studenti individuano un tema di un testo letterario, ne analizzano lo sviluppo e sostengono l’analisi con prove testuali solide e accurate.',
      skills: [
        'Argomento e tema',
        'L’evoluzione del personaggio',
        'Citare il testo',
        'Scrittura analitica',
      ],
      days: [
        [
          'Argomento o tema?',
          'Il coraggio è un argomento; «Il coraggio è agire nonostante la paura» è un tema. Classificare esempi.',
        ],
        [
          'Seguire il cambiamento',
          'Leggere un racconto; seguire come e perché cambia il protagonista.',
        ],
        [
          'Raccolta di prove',
          'Raccogliere citazioni.\n\n| Citazione | Che cosa mostra | Legame con il tema |\n|---|---|---|',
        ],
        [
          'Enunciare il tema',
          'Scrivere l’enunciato del tema e un riassunto oggettivo del racconto.',
        ],
        [
          'Paragrafo di analisi',
          'Scrivere e far rivedere a un compagno un paragrafo: L’autore sviluppa il tema ___ attraverso ___',
        ],
      ],
    },
    zh: {
      name: '文学作品的主题',
      description: '从话题走向主题，并用有力的文本证据加以证明。',
      objective:
        '学生确定文学作品的一个主题，分析它如何展开，并用充分有力的文本证据支持自己的分析。',
      skills: ['话题与主题', '人物的变化', '引用文本证据', '分析性写作'],
      days: [
        ['话题还是主题？', '“勇气”是话题；“勇气就是在恐惧中仍然行动”是主题。给例子分类。'],
        ['追踪变化', '读一篇短篇小说；追踪主人公如何变化以及为什么变化。'],
        ['证据记录', '收集引文。\n\n| 引文 | 说明了什么 | 与主题的联系 |\n|---|---|---|'],
        ['主题句', '写出主题句和一段客观的故事概要。'],
        ['分析段落', '写一段分析并同伴互评：作者通过 ___ 展开主题 ___'],
      ],
    },
  },
};

const chemistryLab: StarterTemplate = {
  id: 'chemical-reactions-lab',
  subject: 'science',
  grades: ['9', '10'],
  standards: ['CCSS.ELA-Literacy.RST.9-10.3', 'CCSS.ELA-Literacy.WHST.9-10.2'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Chemical Reactions Lab Report',
      description: 'Observe a reaction, test conservation of mass and write a full lab report.',
      objective:
        'Students follow a multistep lab procedure precisely, record and explain their results, and write an informative lab report.',
      skills: [
        'Signs of a chemical reaction',
        'Following a procedure safely',
        'Conservation of mass',
        'Writing a lab report',
      ],
      days: [
        [
          'Signs of a reaction',
          'Demonstrations: color change, gas, temperature change, precipitate.',
        ],
        [
          'Safety and procedure',
          'Goggles on; read the baking soda and vinegar procedure and predict.',
        ],
        [
          'Run the lab',
          'Measure mass in an open and a closed container.\n\n| Trial | Mass before (g) | Mass after (g) | Observations |\n|---|---|---|---|',
        ],
        [
          'The equation',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. Why did the open container lose mass?',
        ],
        ['Lab report', 'Write the analysis and conclusion: Mass was conserved because ___'],
      ],
    },
    es: {
      name: 'Informe de laboratorio: reacciones químicas',
      description:
        'Observar una reacción, comprobar la conservación de la masa y redactar un informe completo.',
      objective:
        'Los estudiantes siguen con precisión un procedimiento de laboratorio de varios pasos, registran y explican sus resultados y redactan un informe de laboratorio.',
      skills: [
        'Señales de una reacción química',
        'Seguir un procedimiento con seguridad',
        'Conservación de la masa',
        'Redactar un informe de laboratorio',
      ],
      days: [
        [
          'Señales de una reacción',
          'Demostraciones: cambio de color, gas, cambio de temperatura, precipitado.',
        ],
        [
          'Seguridad y procedimiento',
          'Gafas puestas; leer el procedimiento con bicarbonato y vinagre y predecir.',
        ],
        [
          'Realizar el laboratorio',
          'Medir la masa en un recipiente abierto y en uno cerrado.\n\n| Prueba | Masa antes (g) | Masa después (g) | Observaciones |\n|---|---|---|---|',
        ],
        [
          'La ecuación',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. ¿Por qué perdió masa el recipiente abierto?',
        ],
        [
          'Informe de laboratorio',
          'Redactar el análisis y la conclusión: La masa se conservó porque ___',
        ],
      ],
    },
    fr: {
      name: 'Compte rendu de TP : les réactions chimiques',
      description:
        'Observer une réaction, vérifier la conservation de la masse et rédiger un compte rendu complet.',
      objective:
        'Les élèves suivent avec précision un protocole en plusieurs étapes, notent et expliquent leurs résultats et rédigent un compte rendu de travaux pratiques.',
      skills: [
        'Les indices d’une réaction chimique',
        'Suivre un protocole en sécurité',
        'La conservation de la masse',
        'Rédiger un compte rendu',
      ],
      days: [
        [
          'Indices d’une réaction',
          'Démonstrations : changement de couleur, gaz, variation de température, précipité.',
        ],
        [
          'Sécurité et protocole',
          'Lunettes de protection ; lire le protocole bicarbonate et vinaigre et faire une prédiction.',
        ],
        [
          'Réaliser le TP',
          'Mesurer la masse dans un récipient ouvert et dans un récipient fermé.\n\n| Essai | Masse avant (g) | Masse après (g) | Observations |\n|---|---|---|---|',
        ],
        [
          'L’équation',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. Pourquoi le récipient ouvert a-t-il perdu de la masse ?',
        ],
        [
          'Compte rendu',
          'Rédiger l’analyse et la conclusion : La masse s’est conservée parce que ___',
        ],
      ],
    },
    pt: {
      name: 'Relatório de laboratório: reações químicas',
      description:
        'Observar uma reação, testar a conservação da massa e redigir um relatório completo.',
      objective:
        'Os alunos seguem com precisão um procedimento de laboratório de várias etapas, registram e explicam seus resultados e redigem um relatório de laboratório.',
      skills: [
        'Sinais de uma reação química',
        'Seguir um procedimento com segurança',
        'Conservação da massa',
        'Redigir um relatório',
      ],
      days: [
        [
          'Sinais de uma reação',
          'Demonstrações: mudança de cor, gás, mudança de temperatura, precipitado.',
        ],
        [
          'Segurança e procedimento',
          'Óculos de proteção; ler o procedimento com bicarbonato e vinagre e fazer uma previsão.',
        ],
        [
          'Realizar o experimento',
          'Medir a massa num recipiente aberto e num fechado.\n\n| Teste | Massa antes (g) | Massa depois (g) | Observações |\n|---|---|---|---|',
        ],
        [
          'A equação',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. Por que o recipiente aberto perdeu massa?',
        ],
        ['Relatório', 'Redigir a análise e a conclusão: A massa se conservou porque ___'],
      ],
    },
    de: {
      name: 'Versuchsprotokoll: chemische Reaktionen',
      description:
        'Eine Reaktion beobachten, die Massenerhaltung prüfen und ein vollständiges Protokoll schreiben.',
      objective:
        'Die Schülerinnen und Schüler folgen genau einer mehrstufigen Versuchsanleitung, halten ihre Ergebnisse fest, erklären sie und schreiben ein Versuchsprotokoll.',
      skills: [
        'Anzeichen einer chemischen Reaktion',
        'Sicher nach Anleitung arbeiten',
        'Massenerhaltung',
        'Ein Protokoll schreiben',
      ],
      days: [
        [
          'Anzeichen einer Reaktion',
          'Vorführungen: Farbänderung, Gas, Temperaturänderung, Niederschlag.',
        ],
        [
          'Sicherheit und Anleitung',
          'Schutzbrille auf; die Anleitung mit Natron und Essig lesen und eine Vermutung aufstellen.',
        ],
        [
          'Der Versuch',
          'Die Masse in einem offenen und einem geschlossenen Gefäß messen.\n\n| Durchgang | Masse vorher (g) | Masse nachher (g) | Beobachtungen |\n|---|---|---|---|',
        ],
        [
          'Die Gleichung',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. Warum hat das offene Gefäß Masse verloren?',
        ],
        ['Versuchsprotokoll', 'Auswertung und Fazit schreiben: Die Masse blieb erhalten, weil ___'],
      ],
    },
    it: {
      name: 'Relazione di laboratorio: le reazioni chimiche',
      description:
        'Osservare una reazione, verificare la conservazione della massa e scrivere una relazione completa.',
      objective:
        'Gli studenti seguono con precisione una procedura di laboratorio in più passaggi, registrano e spiegano i risultati e scrivono una relazione di laboratorio.',
      skills: [
        'Segni di una reazione chimica',
        'Seguire una procedura in sicurezza',
        'Conservazione della massa',
        'Scrivere una relazione',
      ],
      days: [
        [
          'Segni di una reazione',
          'Dimostrazioni: cambiamento di colore, gas, variazione di temperatura, precipitato.',
        ],
        [
          'Sicurezza e procedura',
          'Occhiali protettivi; leggere la procedura con bicarbonato e aceto e fare una previsione.',
        ],
        [
          'Svolgere l’esperimento',
          'Misurare la massa in un contenitore aperto e in uno chiuso.\n\n| Prova | Massa prima (g) | Massa dopo (g) | Osservazioni |\n|---|---|---|---|',
        ],
        [
          'L’equazione',
          'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂. Perché il contenitore aperto ha perso massa?',
        ],
        [
          'Relazione di laboratorio',
          'Scrivere l’analisi e la conclusione: La massa si è conservata perché ___',
        ],
      ],
    },
    zh: {
      name: '化学反应实验报告',
      description: '观察化学反应，验证质量守恒，并写一份完整的实验报告。',
      objective: '学生准确按照多步骤实验步骤操作，记录并解释结果，撰写实验报告。',
      skills: ['化学反应的迹象', '安全地按步骤操作', '质量守恒', '撰写实验报告'],
      days: [
        ['反应的迹象', '演示：颜色变化、产生气体、温度变化、生成沉淀。'],
        ['安全与步骤', '戴好护目镜；阅读小苏打和醋的实验步骤并作出预测。'],
        [
          '进行实验',
          '分别在敞口和密闭容器中测量质量。\n\n| 次数 | 反应前质量（g） | 反应后质量（g） | 观察 |\n|---|---|---|---|',
        ],
        ['化学方程式', 'NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂。为什么敞口容器的质量减少了？'],
        ['实验报告', '写出分析和结论：质量守恒，因为 ___'],
      ],
    },
  },
};

const billToLaw: StarterTemplate = {
  id: 'how-a-bill-becomes-law',
  subject: 'social_studies',
  grades: ['11', '12'],
  standards: ['CCSS.ELA-Literacy.RH.11-12.1', 'CCSS.ELA-Literacy.RH.11-12.7'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'How a Bill Becomes a Law',
      description:
        'Follow a real bill through the U.S. Congress and hold a mock committee hearing.',
      objective:
        'Students trace the steps of federal lawmaking, cite evidence from primary documents such as bill texts, and combine information from several sources to explain why most bills never become law.',
      skills: [
        'Steps of federal lawmaking',
        'Reading a bill',
        'Committees and votes',
        'Veto and override',
      ],
      days: [
        [
          'Where laws start',
          'Introducing a bill in the House or Senate; browse a real bill on congress.gov.',
        ],
        ['Committees', 'Read a bill summary and its actions; why do most bills stop here?'],
        [
          'The full path',
          'Build a flowchart.\n\n| Step | Who acts | What can happen |\n|---|---|---|\n| Veto | President | Congress can override with a two-thirds vote in each chamber |',
        ],
        ['Mock committee', 'Hold a hearing and mark up a class bill; vote to report it or not.'],
        [
          'Floor vote',
          'Debate and vote; exit ticket: The hardest step for a bill is ___ because ___',
        ],
      ],
    },
    es: {
      name: 'Cómo un proyecto de ley se convierte en ley',
      description:
        'Seguir un proyecto real por el Congreso de EE. UU. y celebrar una audiencia de comisión simulada.',
      objective:
        'Los estudiantes trazan los pasos para aprobar una ley federal, citan evidencia de documentos primarios como el texto de un proyecto y combinan varias fuentes para explicar por qué la mayoría de los proyectos nunca se convierten en ley.',
      skills: [
        'Pasos para aprobar una ley federal',
        'Leer un proyecto de ley',
        'Comisiones y votaciones',
        'Veto y anulación del veto',
      ],
      days: [
        [
          'Dónde nacen las leyes',
          'Presentar un proyecto en la Cámara o el Senado; explorar un proyecto real en congress.gov.',
        ],
        [
          'Las comisiones',
          'Leer el resumen de un proyecto y sus trámites; ¿por qué la mayoría se detiene aquí?',
        ],
        [
          'El camino completo',
          'Hacer un diagrama de flujo.\n\n| Paso | Quién actúa | Qué puede pasar |\n|---|---|---|\n| Veto | Presidente | El Congreso puede anularlo con dos tercios de los votos en cada cámara |',
        ],
        [
          'Comisión simulada',
          'Celebrar una audiencia y enmendar un proyecto de la clase; votar si se informa o no.',
        ],
        [
          'Votación en el pleno',
          'Debatir y votar; boleto de salida: El paso más difícil para un proyecto es ___ porque ___',
        ],
      ],
    },
    fr: {
      name: 'Comment une proposition de loi devient une loi (États-Unis)',
      description:
        'Suivre un vrai texte au Congrès des États-Unis et organiser une audition de commission simulée.',
      objective:
        'Les élèves retracent les étapes de l’adoption d’une loi fédérale, citent des documents primaires comme le texte d’une proposition et croisent plusieurs sources pour expliquer pourquoi la plupart des textes ne deviennent jamais des lois.',
      skills: [
        'Les étapes de la loi fédérale',
        'Lire un texte de loi',
        'Commissions et votes',
        'Veto et dépassement du veto',
      ],
      days: [
        [
          'D’où viennent les lois',
          'Déposer un texte à la Chambre ou au Sénat ; consulter un vrai texte sur congress.gov.',
        ],
        [
          'Les commissions',
          'Lire le résumé d’un texte et son parcours ; pourquoi la plupart s’arrêtent-ils ici ?',
        ],
        [
          'Le parcours complet',
          'Construire un organigramme.\n\n| Étape | Qui agit | Ce qui peut arriver |\n|---|---|---|\n| Veto | Président | Le Congrès peut le surmonter à la majorité des deux tiers dans chaque chambre |',
        ],
        [
          'Commission simulée',
          'Tenir une audition et amender un texte de la classe ; voter pour le transmettre ou non.',
        ],
        [
          'Vote en séance',
          'Débattre et voter ; billet de sortie : L’étape la plus difficile pour un texte est ___ parce que ___',
        ],
      ],
    },
    pt: {
      name: 'Como um projeto de lei se torna lei (EUA)',
      description:
        'Acompanhar um projeto real no Congresso dos EUA e realizar uma audiência simulada de comissão.',
      objective:
        'Os alunos traçam as etapas da criação de uma lei federal, citam evidências de documentos primários como o texto de um projeto e combinam várias fontes para explicar por que a maioria dos projetos nunca vira lei.',
      skills: [
        'Etapas da lei federal',
        'Ler um projeto de lei',
        'Comissões e votações',
        'Veto e derrubada do veto',
      ],
      days: [
        [
          'Onde as leis começam',
          'Apresentar um projeto na Câmara ou no Senado; explorar um projeto real em congress.gov.',
        ],
        [
          'As comissões',
          'Ler o resumo de um projeto e sua tramitação; por que a maioria para aqui?',
        ],
        [
          'O caminho completo',
          'Montar um fluxograma.\n\n| Etapa | Quem age | O que pode acontecer |\n|---|---|---|\n| Veto | Presidente | O Congresso pode derrubá-lo com dois terços dos votos em cada casa |',
        ],
        [
          'Comissão simulada',
          'Realizar uma audiência e emendar um projeto da turma; votar se ele segue ou não.',
        ],
        [
          'Votação em plenário',
          'Debater e votar; bilhete de saída: A etapa mais difícil para um projeto é ___ porque ___',
        ],
      ],
    },
    de: {
      name: 'Wie ein Gesetzentwurf zum Gesetz wird (USA)',
      description:
        'Einen echten Entwurf durch den US-Kongress verfolgen und eine Ausschussanhörung nachspielen.',
      objective:
        'Die Schülerinnen und Schüler verfolgen die Schritte der Bundesgesetzgebung, belegen Aussagen mit Primärdokumenten wie Gesetzestexten und verbinden mehrere Quellen, um zu erklären, warum die meisten Entwürfe nie Gesetz werden.',
      skills: [
        'Schritte der Bundesgesetzgebung',
        'Einen Gesetzentwurf lesen',
        'Ausschüsse und Abstimmungen',
        'Veto und Überstimmung',
      ],
      days: [
        [
          'Wo Gesetze beginnen',
          'Einen Entwurf im Repräsentantenhaus oder Senat einbringen; einen echten Entwurf auf congress.gov ansehen.',
        ],
        [
          'Ausschüsse',
          'Die Zusammenfassung eines Entwurfs und seinen Verlauf lesen; warum enden die meisten hier?',
        ],
        [
          'Der ganze Weg',
          'Ein Flussdiagramm erstellen.\n\n| Schritt | Wer handelt | Was passieren kann |\n|---|---|---|\n| Veto | Präsident | Der Kongress kann es mit Zweidrittelmehrheit in jeder Kammer überstimmen |',
        ],
        [
          'Ausschuss-Simulation',
          'Eine Anhörung abhalten und einen Klassenentwurf überarbeiten; abstimmen, ob er weitergeht.',
        ],
        [
          'Abstimmung im Plenum',
          'Debattieren und abstimmen; Abschlusskarte: Der schwierigste Schritt für einen Entwurf ist ___, weil ___',
        ],
      ],
    },
    it: {
      name: 'Come una proposta diventa legge (Stati Uniti)',
      description:
        'Seguire una vera proposta nel Congresso degli Stati Uniti e simulare un’audizione in commissione.',
      objective:
        'Gli studenti ricostruiscono le fasi dell’approvazione di una legge federale, citano documenti primari come il testo di una proposta e combinano più fonti per spiegare perché la maggior parte delle proposte non diventa mai legge.',
      skills: [
        'Le fasi della legge federale',
        'Leggere una proposta di legge',
        'Commissioni e votazioni',
        'Veto e superamento del veto',
      ],
      days: [
        [
          'Dove nascono le leggi',
          'Presentare una proposta alla Camera o al Senato; esplorare una vera proposta su congress.gov.',
        ],
        [
          'Le commissioni',
          'Leggere il riassunto di una proposta e il suo iter; perché la maggior parte si ferma qui?',
        ],
        [
          'Il percorso completo',
          'Costruire un diagramma di flusso.\n\n| Fase | Chi agisce | Che cosa può succedere |\n|---|---|---|\n| Veto | Presidente | Il Congresso può superarlo con i due terzi dei voti in ciascuna camera |',
        ],
        [
          'Commissione simulata',
          'Tenere un’audizione ed emendare una proposta della classe; votare se farla proseguire.',
        ],
        [
          'Voto in aula',
          'Dibattere e votare; biglietto di uscita: La fase più difficile per una proposta è ___ perché ___',
        ],
      ],
    },
    zh: {
      name: '美国的法案如何成为法律',
      description: '追踪一项真实法案在美国国会的进程，并举行模拟委员会听证会。',
      objective:
        '学生梳理联邦立法的步骤，引用法案文本等原始文件中的证据，并综合多个来源解释为什么大多数法案最终没有成为法律。',
      skills: ['联邦立法的步骤', '阅读法案', '委员会与表决', '否决与推翻否决'],
      days: [
        ['法律从哪里开始', '在众议院或参议院提出法案；在 congress.gov 浏览一项真实法案。'],
        ['委员会', '阅读法案摘要及其进程；为什么大多数法案止步于此？'],
        [
          '完整流程',
          '制作流程图。\n\n| 步骤 | 由谁行动 | 可能发生什么 |\n|---|---|---|\n| 否决 | 总统 | 国会两院各以三分之二多数票可推翻否决 |',
        ],
        ['模拟委员会', '举行听证会并修改一项班级法案；表决是否提交。'],
        ['全院表决', '辩论并表决；出门条：法案最难通过的一步是 ___，因为 ___'],
      ],
    },
  },
};

export const highSchoolStarters: readonly StarterTemplate[] = [
  linearEquations,
  theme,
  chemistryLab,
  billToLaw,
];
