import type { StarterTemplate } from '../starter-templates.ts';
import { progression } from './progression.ts';

// The first five starters, now in every language. English and Spanish are as they were.

const fractions: StarterTemplate = {
  id: 'fractions-intro',
  subject: 'math',
  grades: ['3'],
  standards: ['CCSS.Math.Content.3.NF.A.1', 'CCSS.Math.Content.3.NF.A.3'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Introduction to Fractions',
      description: 'A week that builds fractions from equal shares to comparing them.',
      objective:
        'Students understand a fraction as equal parts of a whole and compare simple fractions.',
      skills: ['Equal parts', 'Numerator and denominator', 'Comparing fractions'],
      days: [
        [
          'Equal shares',
          'Fold paper strips into halves, fourths and eighths.\n\nWord bank: whole, part, equal',
        ],
        [
          'Naming fractions',
          'Model writing 1/4 and 3/4.\n\n| Picture | Fraction |\n|---|---|\n| 1 of 4 parts | 1/4 |\n| 3 of 4 parts | 3/4 |',
        ],
        ['Fractions on a number line', 'Stations: number line, fraction circles, drawing.'],
        ['Comparing fractions', 'Use strips to compare: 1/2 ___ 1/4'],
        ['Show what you know', 'Exit ticket and self-reflection: I can ___'],
      ],
    },
    es: {
      name: 'Introducción a las fracciones',
      description: 'Una semana que va de partes iguales a comparar fracciones.',
      objective:
        'Los estudiantes entienden una fracción como partes iguales de un entero y comparan fracciones sencillas.',
      skills: ['Partes iguales', 'Numerador y denominador', 'Comparar fracciones'],
      days: [
        [
          'Partes iguales',
          'Doblar tiras de papel en medios, cuartos y octavos.\n\nVocabulario: entero, parte, igual',
        ],
        [
          'Nombrar fracciones',
          'Modelar cómo escribir 1/4 y 3/4.\n\n| Dibujo | Fracción |\n|---|---|\n| 1 de 4 partes | 1/4 |\n| 3 de 4 partes | 3/4 |',
        ],
        [
          'Fracciones en la recta numérica',
          'Estaciones: recta numérica, círculos de fracciones, dibujo.',
        ],
        ['Comparar fracciones', 'Usar tiras para comparar: 1/2 ___ 1/4'],
        ['Demuestra lo que sabes', 'Boleto de salida y autoevaluación: Yo puedo ___'],
      ],
    },
    fr: {
      name: 'Introduction aux fractions',
      description: 'Une semaine qui va des parts égales à la comparaison des fractions.',
      objective:
        'Les élèves comprennent une fraction comme des parts égales d’un tout et comparent des fractions simples.',
      skills: ['Parts égales', 'Numérateur et dénominateur', 'Comparer des fractions'],
      days: [
        [
          'Parts égales',
          'Plier des bandes de papier en demis, en quarts et en huitièmes.\n\nVocabulaire : tout, part, égal',
        ],
        [
          'Nommer les fractions',
          'Montrer comment écrire 1/4 et 3/4.\n\n| Dessin | Fraction |\n|---|---|\n| 1 part sur 4 | 1/4 |\n| 3 parts sur 4 | 3/4 |',
        ],
        [
          'Les fractions sur une droite graduée',
          'Ateliers : droite graduée, disques de fractions, dessin.',
        ],
        ['Comparer des fractions', 'Comparer avec les bandes : 1/2 ___ 1/4'],
        ['Montre ce que tu sais', 'Billet de sortie et autoévaluation : Je sais ___'],
      ],
    },
    pt: {
      name: 'Introdução às frações',
      description: 'Uma semana que vai das partes iguais à comparação de frações.',
      objective:
        'Os alunos entendem uma fração como partes iguais de um inteiro e comparam frações simples.',
      skills: ['Partes iguais', 'Numerador e denominador', 'Comparar frações'],
      days: [
        [
          'Partes iguais',
          'Dobrar tiras de papel em metades, quartos e oitavos.\n\nVocabulário: inteiro, parte, igual',
        ],
        [
          'Nomear frações',
          'Mostrar como escrever 1/4 e 3/4.\n\n| Desenho | Fração |\n|---|---|\n| 1 de 4 partes | 1/4 |\n| 3 de 4 partes | 3/4 |',
        ],
        ['Frações na reta numérica', 'Estações: reta numérica, círculos de frações, desenho.'],
        ['Comparar frações', 'Usar as tiras para comparar: 1/2 ___ 1/4'],
        ['Mostre o que sabe', 'Bilhete de saída e autoavaliação: Eu consigo ___'],
      ],
    },
    de: {
      name: 'Einführung in die Brüche',
      description: 'Eine Woche von gleichen Teilen bis zum Vergleichen von Brüchen.',
      objective:
        'Die Schülerinnen und Schüler verstehen einen Bruch als gleiche Teile eines Ganzen und vergleichen einfache Brüche.',
      skills: ['Gleiche Teile', 'Zähler und Nenner', 'Brüche vergleichen'],
      days: [
        [
          'Gleiche Teile',
          'Papierstreifen in Halbe, Viertel und Achtel falten.\n\nWortspeicher: Ganzes, Teil, gleich',
        ],
        [
          'Brüche benennen',
          'Vormachen, wie man 1/4 und 3/4 schreibt.\n\n| Bild | Bruch |\n|---|---|\n| 1 von 4 Teilen | 1/4 |\n| 3 von 4 Teilen | 3/4 |',
        ],
        ['Brüche am Zahlenstrahl', 'Stationen: Zahlenstrahl, Bruchkreise, Zeichnen.'],
        ['Brüche vergleichen', 'Mit den Streifen vergleichen: 1/2 ___ 1/4'],
        ['Zeig, was du kannst', 'Abschlusskarte und Selbsteinschätzung: Ich kann ___'],
      ],
    },
    it: {
      name: 'Introduzione alle frazioni',
      description: 'Una settimana che va dalle parti uguali al confronto tra frazioni.',
      objective:
        'Gli studenti comprendono una frazione come parti uguali di un intero e confrontano frazioni semplici.',
      skills: ['Parti uguali', 'Numeratore e denominatore', 'Confrontare le frazioni'],
      days: [
        [
          'Parti uguali',
          'Piegare strisce di carta in metà, quarti e ottavi.\n\nParole chiave: intero, parte, uguale',
        ],
        [
          'Dare un nome alle frazioni',
          'Mostrare come si scrivono 1/4 e 3/4.\n\n| Disegno | Frazione |\n|---|---|\n| 1 parte su 4 | 1/4 |\n| 3 parti su 4 | 3/4 |',
        ],
        [
          'Le frazioni sulla linea dei numeri',
          'Stazioni: linea dei numeri, cerchi delle frazioni, disegno.',
        ],
        ['Confrontare le frazioni', 'Usare le strisce per confrontare: 1/2 ___ 1/4'],
        ['Mostra cosa sai', 'Biglietto di uscita e autovalutazione: So ___'],
      ],
    },
    zh: {
      name: '分数入门',
      description: '一周内从平均分走到比较分数。',
      objective: '学生理解分数是把一个整体平均分成的若干份，并能比较简单的分数。',
      skills: ['平均分', '分子和分母', '比较分数'],
      days: [
        ['平均分', '把纸条折成二等份、四等份和八等份。\n\n词汇：整体、部分、相等'],
        [
          '认识分数',
          '示范如何写 1/4 和 3/4。\n\n| 图 | 分数 |\n|---|---|\n| 4 份中的 1 份 | 1/4 |\n| 4 份中的 3 份 | 3/4 |',
        ],
        ['数轴上的分数', '学习站：数轴、分数圆片、画图。'],
        ['比较分数', '用纸条比较：1/2 ___ 1/4'],
        ['展示所学', '出门条和自我反思：我能 ___'],
      ],
    },
  },
};

const reading: StarterTemplate = {
  id: 'reading-comprehension',
  subject: 'ela',
  grades: ['4'],
  standards: ['CCSS.ELA-Literacy.RL.4.1', 'CCSS.ELA-Literacy.RL.4.2'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Reading Comprehension Strategies',
      description: 'Predict, question, infer and summarize with one shared story.',
      objective: 'Students use evidence from the text to explain what it says and infer its theme.',
      skills: ['Predicting', 'Asking questions', 'Making inferences', 'Summarizing'],
      days: [
        ['Predict', 'Picture walk and predictions chart.'],
        ['Question', 'Think-aloud while reading; students write two questions.'],
        [
          'Infer',
          'Clue + what I know = inference.\n\n| Clue | What I know | Inference |\n|---|---|---|',
        ],
        ['Summarize', 'Somebody–Wanted–But–So–Then summary in pairs.'],
        ['Theme', 'Short passage quiz: the theme is ___ because ___'],
      ],
    },
    es: {
      name: 'Estrategias de comprensión lectora',
      description: 'Predecir, preguntar, inferir y resumir con un mismo cuento.',
      objective:
        'Los estudiantes usan evidencia del texto para explicar lo que dice e inferir su tema.',
      skills: ['Predecir', 'Hacer preguntas', 'Inferir', 'Resumir'],
      days: [
        ['Predecir', 'Recorrido por las imágenes y tabla de predicciones.'],
        ['Preguntar', 'Lectura en voz alta pensando; cada estudiante escribe dos preguntas.'],
        [
          'Inferir',
          'Pista + lo que sé = inferencia.\n\n| Pista | Lo que sé | Inferencia |\n|---|---|---|',
        ],
        ['Resumir', 'Resumen en parejas: Alguien–Quería–Pero–Entonces–Al final.'],
        ['Tema', 'Prueba corta: el tema es ___ porque ___'],
      ],
    },
    fr: {
      name: 'Stratégies de compréhension en lecture',
      description: 'Prédire, questionner, inférer et résumer avec une même histoire.',
      objective:
        'Les élèves s’appuient sur le texte pour expliquer ce qu’il dit et en déduire le thème.',
      skills: ['Prédire', 'Poser des questions', 'Faire des inférences', 'Résumer'],
      days: [
        ['Prédire', 'Feuilletage des images et tableau des prédictions.'],
        ['Questionner', 'Lecture à voix haute commentée ; chaque élève écrit deux questions.'],
        [
          'Inférer',
          'Indice + ce que je sais = inférence.\n\n| Indice | Ce que je sais | Inférence |\n|---|---|---|',
        ],
        ['Résumer', 'Résumé en binôme : Quelqu’un–Voulait–Mais–Alors–Finalement.'],
        ['Thème', 'Petit questionnaire : le thème est ___ parce que ___'],
      ],
    },
    pt: {
      name: 'Estratégias de compreensão leitora',
      description: 'Prever, perguntar, inferir e resumir com uma mesma história.',
      objective:
        'Os alunos usam evidências do texto para explicar o que ele diz e inferir seu tema.',
      skills: ['Prever', 'Fazer perguntas', 'Fazer inferências', 'Resumir'],
      days: [
        ['Prever', 'Passeio pelas imagens e quadro de previsões.'],
        ['Perguntar', 'Leitura em voz alta pensando; cada aluno escreve duas perguntas.'],
        [
          'Inferir',
          'Pista + o que eu sei = inferência.\n\n| Pista | O que eu sei | Inferência |\n|---|---|---|',
        ],
        ['Resumir', 'Resumo em duplas: Alguém–Queria–Mas–Então–No fim.'],
        ['Tema', 'Questionário curto: o tema é ___ porque ___'],
      ],
    },
    de: {
      name: 'Lesestrategien für das Textverständnis',
      description:
        'Vorhersagen, fragen, folgern und zusammenfassen an einer gemeinsamen Geschichte.',
      objective:
        'Die Schülerinnen und Schüler belegen mit dem Text, was er aussagt, und erschließen sein Thema.',
      skills: ['Vorhersagen', 'Fragen stellen', 'Schlussfolgern', 'Zusammenfassen'],
      days: [
        ['Vorhersagen', 'Bilderspaziergang und Tabelle mit Vorhersagen.'],
        ['Fragen', 'Lautes Denken beim Vorlesen; alle schreiben zwei Fragen.'],
        [
          'Folgern',
          'Hinweis + was ich weiß = Schlussfolgerung.\n\n| Hinweis | Was ich weiß | Schlussfolgerung |\n|---|---|---|',
        ],
        ['Zusammenfassen', 'Zusammenfassung zu zweit: Jemand–Wollte–Aber–Also–Am Ende.'],
        ['Thema', 'Kurzer Test zum Text: Das Thema ist ___, weil ___'],
      ],
    },
    it: {
      name: 'Strategie di comprensione della lettura',
      description: 'Prevedere, fare domande, inferire e riassumere con una stessa storia.',
      objective:
        'Gli studenti usano le prove del testo per spiegare ciò che dice e dedurne il tema.',
      skills: ['Fare previsioni', 'Porre domande', 'Fare inferenze', 'Riassumere'],
      days: [
        ['Prevedere', 'Sfogliare le immagini e tabella delle previsioni.'],
        ['Domandare', 'Lettura ad alta voce ragionata; ogni studente scrive due domande.'],
        [
          'Inferire',
          'Indizio + ciò che so = inferenza.\n\n| Indizio | Ciò che so | Inferenza |\n|---|---|---|',
        ],
        ['Riassumere', 'Riassunto a coppie: Qualcuno–Voleva–Ma–Così–Alla fine.'],
        ['Tema', 'Breve verifica sul brano: il tema è ___ perché ___'],
      ],
    },
    zh: {
      name: '阅读理解策略',
      description: '围绕同一个故事练习预测、提问、推断和概括。',
      objective: '学生用文本中的证据说明文本内容并推断其主题。',
      skills: ['预测', '提问', '推断', '概括'],
      days: [
        ['预测', '浏览插图并填写预测表。'],
        ['提问', '边读边说出想法；每名学生写两个问题。'],
        ['推断', '线索 + 已有知识 = 推断。\n\n| 线索 | 我知道的 | 推断 |\n|---|---|---|'],
        ['概括', '两人一组用“谁—想要—但是—于是—最后”概括。'],
        ['主题', '短文小测：主题是 ___，因为 ___'],
      ],
    },
  },
};

const scientificMethod: StarterTemplate = {
  id: 'scientific-method',
  subject: 'science',
  grades: ['6', '7', '8'],
  standards: ['CCSS.ELA-Literacy.RST.6-8.3', 'CCSS.ELA-Literacy.WHST.6-8.2'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Introduction to the Scientific Method',
      description: 'Students plan, run and report a simple experiment.',
      objective: 'Students follow a multistep procedure and write up an experiment.',
      skills: ['Asking testable questions', 'Variables', 'Recording data', 'Drawing conclusions'],
      days: [
        ['Questions and hypotheses', 'What makes a question testable? Sort examples.'],
        ['Variables', 'Identify independent and dependent variables in sample experiments.'],
        [
          'Run the experiment',
          'Paper towel absorbency lab.\n\n| Brand | Water absorbed (mL) |\n|---|---|',
        ],
        ['Analyze data', 'Graph results and compare with the hypothesis.'],
        ['Lab report', 'Write the conclusion: Our hypothesis was ___ because ___'],
      ],
    },
    es: {
      name: 'Introducción al método científico',
      description: 'Los estudiantes planifican, realizan y reportan un experimento sencillo.',
      objective:
        'Los estudiantes siguen un procedimiento de varios pasos y redactan un experimento.',
      skills: ['Preguntas comprobables', 'Variables', 'Registrar datos', 'Sacar conclusiones'],
      days: [
        [
          'Preguntas e hipótesis',
          '¿Qué hace que una pregunta sea comprobable? Clasificar ejemplos.',
        ],
        ['Variables', 'Identificar variables independientes y dependientes en ejemplos.'],
        [
          'Realizar el experimento',
          'Laboratorio de absorción de toallas de papel.\n\n| Marca | Agua absorbida (mL) |\n|---|---|',
        ],
        ['Analizar datos', 'Graficar los resultados y compararlos con la hipótesis.'],
        ['Informe de laboratorio', 'Escribir la conclusión: Nuestra hipótesis fue ___ porque ___'],
      ],
    },
    fr: {
      name: 'Introduction à la démarche scientifique',
      description: 'Les élèves planifient, réalisent et présentent une expérience simple.',
      objective: 'Les élèves suivent une procédure en plusieurs étapes et rédigent une expérience.',
      skills: [
        'Poser des questions vérifiables',
        'Variables',
        'Noter les données',
        'Tirer des conclusions',
      ],
      days: [
        [
          'Questions et hypothèses',
          'Qu’est-ce qui rend une question vérifiable ? Trier des exemples.',
        ],
        ['Variables', 'Repérer les variables indépendantes et dépendantes dans des exemples.'],
        [
          'Réaliser l’expérience',
          'Expérience sur l’absorption de l’essuie-tout.\n\n| Marque | Eau absorbée (mL) |\n|---|---|',
        ],
        ['Analyser les données', 'Tracer un graphique et le comparer à l’hypothèse.'],
        ['Compte rendu', 'Rédiger la conclusion : Notre hypothèse était ___ parce que ___'],
      ],
    },
    pt: {
      name: 'Introdução ao método científico',
      description: 'Os alunos planejam, realizam e relatam um experimento simples.',
      objective: 'Os alunos seguem um procedimento de várias etapas e redigem um experimento.',
      skills: ['Perguntas testáveis', 'Variáveis', 'Registrar dados', 'Tirar conclusões'],
      days: [
        ['Perguntas e hipóteses', 'O que torna uma pergunta testável? Classificar exemplos.'],
        ['Variáveis', 'Identificar variáveis independentes e dependentes em exemplos.'],
        [
          'Realizar o experimento',
          'Experimento de absorção de papel-toalha.\n\n| Marca | Água absorvida (mL) |\n|---|---|',
        ],
        ['Analisar os dados', 'Fazer um gráfico e comparar com a hipótese.'],
        ['Relatório', 'Escrever a conclusão: Nossa hipótese foi ___ porque ___'],
      ],
    },
    de: {
      name: 'Einführung in die naturwissenschaftliche Methode',
      description:
        'Die Klasse plant ein einfaches Experiment, führt es durch und berichtet darüber.',
      objective:
        'Die Schülerinnen und Schüler folgen einer mehrstufigen Anleitung und protokollieren ein Experiment.',
      skills: ['Prüfbare Fragen stellen', 'Variablen', 'Daten festhalten', 'Schlüsse ziehen'],
      days: [
        ['Fragen und Hypothesen', 'Was macht eine Frage prüfbar? Beispiele sortieren.'],
        ['Variablen', 'Unabhängige und abhängige Variablen in Beispielversuchen finden.'],
        [
          'Das Experiment',
          'Versuch zur Saugfähigkeit von Küchenpapier.\n\n| Marke | Aufgesaugtes Wasser (mL) |\n|---|---|',
        ],
        ['Daten auswerten', 'Ergebnisse grafisch darstellen und mit der Hypothese vergleichen.'],
        ['Versuchsprotokoll', 'Das Fazit schreiben: Unsere Hypothese war ___, weil ___'],
      ],
    },
    it: {
      name: 'Introduzione al metodo scientifico',
      description: 'Gli studenti progettano, svolgono e relazionano un semplice esperimento.',
      objective:
        'Gli studenti seguono una procedura in più passaggi e scrivono la relazione di un esperimento.',
      skills: ['Domande verificabili', 'Variabili', 'Registrare i dati', 'Trarre conclusioni'],
      days: [
        ['Domande e ipotesi', 'Che cosa rende verificabile una domanda? Classificare esempi.'],
        ['Variabili', 'Individuare variabili indipendenti e dipendenti in esempi di esperimenti.'],
        [
          'Svolgere l’esperimento',
          'Laboratorio sull’assorbimento della carta da cucina.\n\n| Marca | Acqua assorbita (mL) |\n|---|---|',
        ],
        [
          'Analizzare i dati',
          'Rappresentare i risultati in un grafico e confrontarli con l’ipotesi.',
        ],
        [
          'Relazione di laboratorio',
          'Scrivere la conclusione: La nostra ipotesi era ___ perché ___',
        ],
      ],
    },
    zh: {
      name: '科学方法入门',
      description: '学生设计、完成并报告一个简单的实验。',
      objective: '学生按照多步骤的步骤进行实验并撰写实验报告。',
      skills: ['提出可检验的问题', '变量', '记录数据', '得出结论'],
      days: [
        ['问题与假设', '什么样的问题可以检验？给例子分类。'],
        ['变量', '在示例实验中找出自变量和因变量。'],
        ['进行实验', '纸巾吸水性实验。\n\n| 品牌 | 吸水量（mL） |\n|---|---|'],
        ['分析数据', '把结果画成图表并与假设比较。'],
        ['实验报告', '写出结论：我们的假设是 ___，因为 ___'],
      ],
    },
  },
};

const writing: StarterTemplate = {
  id: 'writing-workshop',
  subject: 'ela',
  grades: ['5'],
  standards: ['CCSS.ELA-Literacy.W.5.3', 'CCSS.ELA-Literacy.W.5.5'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Writing Process Workshop',
      description: 'From brainstorm to published narrative in five days.',
      objective: 'Students plan, draft, revise and edit a short narrative.',
      skills: ['Planning', 'Drafting', 'Revising', 'Editing'],
      days: [
        ['Prewriting', 'Story map: characters, setting, problem, solution.'],
        ['Drafting', 'Write the beginning and middle without stopping to fix spelling.'],
        ['Revising', 'Peer conference: one star and one wish.'],
        ['Editing', 'Checklist: capitals, punctuation, spelling.'],
        ['Publishing', 'Author’s chair and reflection: Next time I will ___'],
      ],
    },
    es: {
      name: 'Taller del proceso de escritura',
      description: 'De la lluvia de ideas a la narración publicada en cinco días.',
      objective: 'Los estudiantes planifican, escriben, revisan y editan una narración corta.',
      skills: ['Planificar', 'Escribir el borrador', 'Revisar', 'Editar'],
      days: [
        ['Preescritura', 'Mapa del cuento: personajes, lugar, problema, solución.'],
        ['Borrador', 'Escribir el inicio y el desarrollo sin detenerse a corregir.'],
        ['Revisión', 'Conferencia entre pares: una estrella y un deseo.'],
        ['Edición', 'Lista de cotejo: mayúsculas, puntuación, ortografía.'],
        ['Publicación', 'Silla del autor y reflexión: La próxima vez voy a ___'],
      ],
    },
    fr: {
      name: 'Atelier du processus d’écriture',
      description: 'Du remue-méninges au récit publié en cinq jours.',
      objective: 'Les élèves planifient, rédigent, révisent et corrigent un court récit.',
      skills: ['Planifier', 'Rédiger un brouillon', 'Réviser', 'Corriger'],
      days: [
        ['Préparation', 'Carte du récit : personnages, lieu, problème, solution.'],
        ['Brouillon', 'Écrire le début et le milieu sans s’arrêter pour corriger.'],
        ['Révision', 'Échange entre pairs : une étoile et un souhait.'],
        ['Correction', 'Liste de vérification : majuscules, ponctuation, orthographe.'],
        ['Publication', 'Chaise de l’auteur et bilan : La prochaine fois, je vais ___'],
      ],
    },
    pt: {
      name: 'Oficina do processo de escrita',
      description: 'Da chuva de ideias à narrativa publicada em cinco dias.',
      objective: 'Os alunos planejam, rascunham, revisam e editam uma narrativa curta.',
      skills: ['Planejar', 'Rascunhar', 'Revisar', 'Editar'],
      days: [
        ['Pré-escrita', 'Mapa da história: personagens, cenário, problema, solução.'],
        ['Rascunho', 'Escrever o início e o meio sem parar para corrigir a ortografia.'],
        ['Revisão', 'Conversa entre colegas: uma estrela e um desejo.'],
        ['Edição', 'Lista de verificação: maiúsculas, pontuação, ortografia.'],
        ['Publicação', 'Cadeira do autor e reflexão: Da próxima vez, vou ___'],
      ],
    },
    de: {
      name: 'Schreibwerkstatt: der Schreibprozess',
      description: 'Vom Ideensammeln zur veröffentlichten Erzählung in fünf Tagen.',
      objective:
        'Die Schülerinnen und Schüler planen, entwerfen, überarbeiten und korrigieren eine kurze Erzählung.',
      skills: ['Planen', 'Entwerfen', 'Überarbeiten', 'Korrigieren'],
      days: [
        ['Vorbereitung', 'Geschichtenkarte: Figuren, Ort, Problem, Lösung.'],
        ['Entwurf', 'Anfang und Mitte schreiben, ohne für die Rechtschreibung anzuhalten.'],
        ['Überarbeiten', 'Schreibkonferenz: ein Stern und ein Wunsch.'],
        ['Korrigieren', 'Checkliste: Großschreibung, Satzzeichen, Rechtschreibung.'],
        ['Veröffentlichen', 'Autorenstuhl und Rückblick: Nächstes Mal werde ich ___'],
      ],
    },
    it: {
      name: 'Laboratorio sul processo di scrittura',
      description: 'Dalla raccolta di idee al racconto pubblicato in cinque giorni.',
      objective: 'Gli studenti pianificano, scrivono, rivedono e correggono un breve racconto.',
      skills: ['Pianificare', 'Scrivere la bozza', 'Rivedere', 'Correggere'],
      days: [
        ['Pre-scrittura', 'Mappa della storia: personaggi, ambientazione, problema, soluzione.'],
        ['Bozza', 'Scrivere l’inizio e lo svolgimento senza fermarsi a correggere.'],
        ['Revisione', 'Confronto tra compagni: una stella e un desiderio.'],
        ['Correzione', 'Lista di controllo: maiuscole, punteggiatura, ortografia.'],
        ['Pubblicazione', 'Sedia dell’autore e riflessione: La prossima volta farò ___'],
      ],
    },
    zh: {
      name: '写作过程工作坊',
      description: '五天内从头脑风暴到发表一篇记叙文。',
      objective: '学生构思、起草、修改并校对一篇短篇记叙文。',
      skills: ['构思', '起草', '修改', '校对'],
      days: [
        ['写前准备', '故事地图：人物、场景、问题、解决办法。'],
        ['起草', '写出开头和中间部分，先不停下来改拼写。'],
        ['修改', '同伴交流：一个优点和一个建议。'],
        ['校对', '检查清单：大小写、标点、拼写。'],
        ['发表', '作者分享椅和反思：下次我会 ___'],
      ],
    },
  },
};

const multiplication: StarterTemplate = {
  id: 'multiplication-facts',
  subject: 'math',
  grades: ['3'],
  standards: ['CCSS.Math.Content.3.OA.A.1', 'CCSS.Math.Content.3.OA.C.7'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Mastering Multiplication Facts',
      description: 'Arrays, patterns and games toward fluency within 100.',
      objective: 'Students multiply fluently within 100 using strategies and known facts.',
      skills: ['Equal groups', 'Arrays', 'Fact strategies', 'Fluency'],
      days: [
        ['Equal groups', 'Build equal groups with counters; write 3 × 4 = ___'],
        ['Arrays', 'Draw arrays and turn them around (commutative property).'],
        [
          'Patterns',
          'Find patterns in the 2s, 5s, 9s and 10s.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Fact games', 'Partner games and flash cards.'],
        ['Fluency check', 'Timed check and personal goal: I will practise ___'],
      ],
    },
    es: {
      name: 'Dominio de las tablas de multiplicar',
      description: 'Arreglos, patrones y juegos para multiplicar con fluidez hasta 100.',
      objective:
        'Los estudiantes multiplican con fluidez hasta 100 usando estrategias y datos conocidos.',
      skills: ['Grupos iguales', 'Arreglos', 'Estrategias', 'Fluidez'],
      days: [
        ['Grupos iguales', 'Formar grupos iguales con fichas; escribir 3 × 4 = ___'],
        ['Arreglos', 'Dibujar arreglos y girarlos (propiedad conmutativa).'],
        [
          'Patrones',
          'Buscar patrones en el 2, 5, 9 y 10.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Juegos de tablas', 'Juegos en parejas y tarjetas.'],
        ['Prueba de fluidez', 'Prueba cronometrada y meta personal: Voy a practicar ___'],
      ],
    },
    fr: {
      name: 'Maîtriser les tables de multiplication',
      description: 'Quadrillages, régularités et jeux pour multiplier avec aisance jusqu’à 100.',
      objective:
        'Les élèves multiplient avec aisance jusqu’à 100 à l’aide de stratégies et de faits connus.',
      skills: ['Groupes égaux', 'Quadrillages', 'Stratégies de calcul', 'Automatismes'],
      days: [
        ['Groupes égaux', 'Former des groupes égaux avec des jetons ; écrire 3 × 4 = ___'],
        ['Quadrillages', 'Dessiner des quadrillages et les faire pivoter (commutativité).'],
        [
          'Régularités',
          'Chercher les régularités dans les tables de 2, 5, 9 et 10.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Jeux de tables', 'Jeux en binôme et cartes éclair.'],
        [
          'Contrôle d’automatismes',
          'Épreuve chronométrée et objectif personnel : Je vais m’entraîner à ___',
        ],
      ],
    },
    pt: {
      name: 'Dominando a tabuada',
      description: 'Malhas, padrões e jogos para multiplicar com fluência até 100.',
      objective:
        'Os alunos multiplicam com fluência até 100 usando estratégias e fatos conhecidos.',
      skills: ['Grupos iguais', 'Malhas', 'Estratégias', 'Fluência'],
      days: [
        ['Grupos iguais', 'Formar grupos iguais com fichas; escrever 3 × 4 = ___'],
        ['Malhas', 'Desenhar malhas e girá-las (propriedade comutativa).'],
        [
          'Padrões',
          'Encontrar padrões na tabuada do 2, 5, 9 e 10.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Jogos da tabuada', 'Jogos em duplas e cartões.'],
        ['Teste de fluência', 'Teste cronometrado e meta pessoal: Vou praticar ___'],
      ],
    },
    de: {
      name: 'Das Einmaleins sicher beherrschen',
      description: 'Punktefelder, Muster und Spiele bis zur Sicherheit im Zahlenraum bis 100.',
      objective:
        'Die Schülerinnen und Schüler multiplizieren sicher im Zahlenraum bis 100 mit Strategien und bekannten Aufgaben.',
      skills: ['Gleiche Gruppen', 'Punktefelder', 'Rechenstrategien', 'Sicherheit'],
      days: [
        ['Gleiche Gruppen', 'Gleiche Gruppen mit Plättchen legen; 3 × 4 = ___ schreiben'],
        ['Punktefelder', 'Punktefelder zeichnen und drehen (Tauschaufgabe).'],
        [
          'Muster',
          'Muster in den Reihen 2, 5, 9 und 10 finden.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Einmaleins-Spiele', 'Partnerspiele und Blitzkarten.'],
        ['Blitzrechnen', 'Test mit Zeitvorgabe und persönliches Ziel: Ich übe ___'],
      ],
    },
    it: {
      name: 'Padroneggiare le tabelline',
      description: 'Schieramenti, regolarità e giochi per moltiplicare con sicurezza entro il 100.',
      objective:
        'Gli studenti moltiplicano con sicurezza entro il 100 usando strategie e fatti già noti.',
      skills: ['Gruppi uguali', 'Schieramenti', 'Strategie di calcolo', 'Sicurezza nel calcolo'],
      days: [
        ['Gruppi uguali', 'Formare gruppi uguali con i gettoni; scrivere 3 × 4 = ___'],
        ['Schieramenti', 'Disegnare schieramenti e ruotarli (proprietà commutativa).'],
        [
          'Regolarità',
          'Trovare le regolarità nelle tabelline del 2, 5, 9 e 10.\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['Giochi con le tabelline', 'Giochi a coppie e carte veloci.'],
        ['Verifica di velocità', 'Verifica a tempo e obiettivo personale: Mi eserciterò su ___'],
      ],
    },
    zh: {
      name: '熟练掌握乘法口诀',
      description: '借助点阵图、规律和游戏，熟练计算 100 以内的乘法。',
      objective: '学生运用策略和已知口诀，熟练计算 100 以内的乘法。',
      skills: ['相同的组', '点阵图', '计算策略', '熟练程度'],
      days: [
        ['相同的组', '用计数片摆出相同的组；写出 3 × 4 = ___'],
        ['点阵图', '画点阵图并把它转过来（乘法交换律）。'],
        [
          '找规律',
          '找出 2、5、9 和 10 的乘法规律。\n\n| × | 2 | 5 | 10 |\n|---|---|---|---|\n| 3 | 6 | 15 | 30 |',
        ],
        ['口诀游戏', '同伴游戏和闪卡。'],
        ['熟练度检测', '限时检测和个人目标：我要练习 ___'],
      ],
    },
  },
};

export const originalStarters: readonly [StarterTemplate, ...StarterTemplate[]] = [
  fractions,
  reading,
  scientificMethod,
  writing,
  multiplication,
];
