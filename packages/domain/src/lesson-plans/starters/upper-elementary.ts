import type { StarterTemplate } from '../starter-templates.ts';
import { progression } from './progression.ts';

// Grades 3 to 5.

const mainIdea: StarterTemplate = {
  id: 'main-idea',
  subject: 'ela',
  grades: ['3'],
  standards: ['CCSS.ELA-Literacy.RI.3.1', 'CCSS.ELA-Literacy.RI.3.2'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Main Idea and Key Details',
      description: 'Find what a nonfiction text is mostly about and the details that prove it.',
      objective:
        'Students find the main idea of an informational text and explain how key details support it.',
      skills: ['Topic and main idea', 'Key details', 'Answering with text evidence'],
      days: [
        ['Topic or main idea?', 'Umbrella model: the main idea covers all the details.'],
        ['Key details', 'Read a short article; underline three details that tell the most.'],
        [
          'Putting it together',
          'Table: details hold up the main idea.\n\n| Detail | Detail | Detail | Main idea |\n|---|---|---|---|',
        ],
        ['Text clues', 'Use the title, headings and first sentences as clues; practise in pairs.'],
        ['Show what you know', 'Exit ticket: The main idea is ___ because the text says ___'],
      ],
    },
    es: {
      name: 'Idea principal y detalles clave',
      description: 'Hallar de qué trata un texto informativo y los detalles que lo demuestran.',
      objective:
        'Los estudiantes identifican la idea principal de un texto informativo y explican cómo la apoyan los detalles clave.',
      skills: ['Tema e idea principal', 'Detalles clave', 'Responder con evidencia del texto'],
      days: [
        [
          '¿Tema o idea principal?',
          'Modelo del paraguas: la idea principal cubre todos los detalles.',
        ],
        ['Detalles clave', 'Leer un artículo corto; subrayar los tres detalles que más informan.'],
        [
          'Todo junto',
          'Tabla: los detalles sostienen la idea principal.\n\n| Detalle | Detalle | Detalle | Idea principal |\n|---|---|---|---|',
        ],
        [
          'Pistas del texto',
          'Usar el título, los subtítulos y las primeras oraciones como pistas; practicar en parejas.',
        ],
        [
          'Demuestra lo que sabes',
          'Boleto de salida: La idea principal es ___ porque el texto dice ___',
        ],
      ],
    },
    fr: {
      name: 'Idée principale et détails importants',
      description:
        'Trouver de quoi parle surtout un texte documentaire et les détails qui le prouvent.',
      objective:
        'Les élèves dégagent l’idée principale d’un texte documentaire et expliquent comment les détails importants la soutiennent.',
      skills: [
        'Sujet et idée principale',
        'Détails importants',
        'Répondre avec des preuves du texte',
      ],
      days: [
        [
          'Sujet ou idée principale ?',
          'Le modèle du parapluie : l’idée principale couvre tous les détails.',
        ],
        [
          'Détails importants',
          'Lire un court article ; souligner les trois détails les plus informatifs.',
        ],
        [
          'Tout assembler',
          'Tableau : les détails soutiennent l’idée principale.\n\n| Détail | Détail | Détail | Idée principale |\n|---|---|---|---|',
        ],
        [
          'Les indices du texte',
          'Utiliser le titre, les intertitres et les premières phrases comme indices ; s’entraîner en binôme.',
        ],
        [
          'Montre ce que tu sais',
          'Billet de sortie : L’idée principale est ___ parce que le texte dit ___',
        ],
      ],
    },
    pt: {
      name: 'Ideia principal e detalhes importantes',
      description:
        'Descobrir sobre o que trata um texto informativo e os detalhes que comprovam isso.',
      objective:
        'Os alunos identificam a ideia principal de um texto informativo e explicam como os detalhes importantes a sustentam.',
      skills: [
        'Tema e ideia principal',
        'Detalhes importantes',
        'Responder com evidências do texto',
      ],
      days: [
        [
          'Tema ou ideia principal?',
          'Modelo do guarda-chuva: a ideia principal cobre todos os detalhes.',
        ],
        [
          'Detalhes importantes',
          'Ler um artigo curto; sublinhar os três detalhes que mais informam.',
        ],
        [
          'Juntando tudo',
          'Tabela: os detalhes sustentam a ideia principal.\n\n| Detalhe | Detalhe | Detalhe | Ideia principal |\n|---|---|---|---|',
        ],
        [
          'Pistas do texto',
          'Usar o título, os subtítulos e as primeiras frases como pistas; praticar em duplas.',
        ],
        ['Mostre o que sabe', 'Bilhete de saída: A ideia principal é ___ porque o texto diz ___'],
      ],
    },
    de: {
      name: 'Hauptaussage und wichtige Einzelheiten',
      description:
        'Herausfinden, worum es in einem Sachtext hauptsächlich geht, und es mit Einzelheiten belegen.',
      objective:
        'Die Kinder finden die Hauptaussage eines Sachtextes und erklären, wie wichtige Einzelheiten sie stützen.',
      skills: ['Thema und Hauptaussage', 'Wichtige Einzelheiten', 'Mit Textstellen antworten'],
      days: [
        [
          'Thema oder Hauptaussage?',
          'Schirm-Modell: Die Hauptaussage überspannt alle Einzelheiten.',
        ],
        [
          'Wichtige Einzelheiten',
          'Einen kurzen Artikel lesen; die drei aussagekräftigsten Einzelheiten unterstreichen.',
        ],
        [
          'Alles zusammen',
          'Tabelle: Einzelheiten tragen die Hauptaussage.\n\n| Einzelheit | Einzelheit | Einzelheit | Hauptaussage |\n|---|---|---|---|',
        ],
        [
          'Hinweise im Text',
          'Titel, Zwischenüberschriften und erste Sätze als Hinweise nutzen; zu zweit üben.',
        ],
        ['Zeig, was du kannst', 'Abschlusskarte: Die Hauptaussage ist ___, weil im Text steht ___'],
      ],
    },
    it: {
      name: 'Idea principale e dettagli chiave',
      description:
        'Capire di che cosa parla soprattutto un testo informativo e quali dettagli lo dimostrano.',
      objective:
        'Gli alunni individuano l’idea principale di un testo informativo e spiegano come i dettagli chiave la sostengono.',
      skills: ['Argomento e idea principale', 'Dettagli chiave', 'Rispondere con prove dal testo'],
      days: [
        [
          'Argomento o idea principale?',
          'Il modello dell’ombrello: l’idea principale copre tutti i dettagli.',
        ],
        [
          'Dettagli chiave',
          'Leggere un breve articolo; sottolineare i tre dettagli più informativi.',
        ],
        [
          'Mettere tutto insieme',
          'Tabella: i dettagli sostengono l’idea principale.\n\n| Dettaglio | Dettaglio | Dettaglio | Idea principale |\n|---|---|---|---|',
        ],
        [
          'Indizi nel testo',
          'Usare titolo, sottotitoli e prime frasi come indizi; esercitarsi a coppie.',
        ],
        [
          'Mostra cosa sai',
          'Biglietto di uscita: L’idea principale è ___ perché il testo dice ___',
        ],
      ],
    },
    zh: {
      name: '中心思想和关键细节',
      description: '找出说明文主要讲什么，以及证明它的细节。',
      objective: '学生找出说明文的中心思想，并解释关键细节如何支持它。',
      skills: ['话题与中心思想', '关键细节', '用文本证据回答'],
      days: [
        ['话题还是中心思想？', '雨伞模型：中心思想覆盖所有细节。'],
        ['关键细节', '读一篇短文；画出最能说明问题的三个细节。'],
        [
          '整合起来',
          '表格：细节支撑中心思想。\n\n| 细节 | 细节 | 细节 | 中心思想 |\n|---|---|---|---|',
        ],
        ['文本线索', '把标题、小标题和开头句当作线索；两人一组练习。'],
        ['展示所学', '出门条：中心思想是 ___，因为文中说 ___'],
      ],
    },
  },
};

const areaPerimeter: StarterTemplate = {
  id: 'area-and-perimeter',
  subject: 'math',
  grades: ['4'],
  standards: ['CCSS.Math.Content.4.MD.A.3'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Area and Perimeter',
      description:
        'Measure around and inside rectangles, then use the formulas to solve real problems.',
      objective:
        'Students apply the area and perimeter formulas for rectangles to solve real-world problems, including finding a missing side.',
      skills: ['Perimeter', 'Area in square units', 'Formulas', 'Missing side lengths'],
      days: [
        ['Perimeter', 'Measure the edges of desks and books; add all the sides.'],
        ['Area', 'Tile rectangles with square units; count, then multiply rows × columns.'],
        [
          'The formulas',
          'A = l × w and P = 2l + 2w.\n\n| Length | Width | Area | Perimeter |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        ['Missing sides', 'A garden has an area of 36 m² and a length of 9 m. How wide is it?'],
        [
          'Design challenge',
          'Design a garden with a perimeter of 24 m and the biggest area: My best design is ___',
        ],
      ],
    },
    es: {
      name: 'Área y perímetro',
      description:
        'Medir alrededor y dentro de rectángulos y usar las fórmulas en problemas reales.',
      objective:
        'Los estudiantes aplican las fórmulas de área y perímetro de rectángulos para resolver problemas de la vida real, incluso hallar un lado desconocido.',
      skills: ['Perímetro', 'Área en unidades cuadradas', 'Fórmulas', 'Lados desconocidos'],
      days: [
        ['Perímetro', 'Medir los bordes de pupitres y libros; sumar todos los lados.'],
        [
          'Área',
          'Cubrir rectángulos con unidades cuadradas; contar y luego multiplicar filas × columnas.',
        ],
        [
          'Las fórmulas',
          'A = l × a y P = 2l + 2a.\n\n| Largo | Ancho | Área | Perímetro |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        [
          'Lados desconocidos',
          'Un huerto tiene un área de 36 m² y un largo de 9 m. ¿Cuánto mide de ancho?',
        ],
        [
          'Reto de diseño',
          'Diseñar un huerto con 24 m de perímetro y la mayor área posible: Mi mejor diseño es ___',
        ],
      ],
    },
    fr: {
      name: 'Aire et périmètre',
      description:
        'Mesurer le tour et l’intérieur de rectangles, puis utiliser les formules dans des problèmes concrets.',
      objective:
        'Les élèves appliquent les formules d’aire et de périmètre du rectangle pour résoudre des problèmes concrets, y compris trouver un côté inconnu.',
      skills: ['Périmètre', 'Aire en unités carrées', 'Formules', 'Côtés inconnus'],
      days: [
        ['Périmètre', 'Mesurer les bords des tables et des livres ; additionner tous les côtés.'],
        [
          'Aire',
          'Paver des rectangles avec des carrés unités ; compter, puis multiplier lignes × colonnes.',
        ],
        [
          'Les formules',
          'A = L × l et P = 2L + 2l.\n\n| Longueur | Largeur | Aire | Périmètre |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        [
          'Côtés inconnus',
          'Un potager a une aire de 36 m² et une longueur de 9 m. Quelle est sa largeur ?',
        ],
        [
          'Défi de conception',
          'Dessiner un potager de 24 m de périmètre et de plus grande aire : Mon meilleur plan est ___',
        ],
      ],
    },
    pt: {
      name: 'Área e perímetro',
      description:
        'Medir o contorno e o interior de retângulos e usar as fórmulas em problemas reais.',
      objective:
        'Os alunos aplicam as fórmulas de área e perímetro do retângulo para resolver problemas do dia a dia, inclusive encontrar um lado desconhecido.',
      skills: ['Perímetro', 'Área em unidades quadradas', 'Fórmulas', 'Lados desconhecidos'],
      days: [
        ['Perímetro', 'Medir as bordas de carteiras e livros; somar todos os lados.'],
        [
          'Área',
          'Cobrir retângulos com unidades quadradas; contar e depois multiplicar linhas × colunas.',
        ],
        [
          'As fórmulas',
          'A = c × l e P = 2c + 2l.\n\n| Comprimento | Largura | Área | Perímetro |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        [
          'Lados desconhecidos',
          'Uma horta tem área de 36 m² e comprimento de 9 m. Qual é a largura?',
        ],
        [
          'Desafio de projeto',
          'Projetar uma horta com 24 m de perímetro e a maior área possível: Meu melhor projeto é ___',
        ],
      ],
    },
    de: {
      name: 'Flächeninhalt und Umfang',
      description:
        'Um Rechtecke herum und in ihnen messen und die Formeln bei echten Aufgaben anwenden.',
      objective:
        'Die Kinder wenden die Formeln für Flächeninhalt und Umfang von Rechtecken bei Sachaufgaben an, auch um eine fehlende Seite zu finden.',
      skills: ['Umfang', 'Flächeninhalt in Quadrateinheiten', 'Formeln', 'Fehlende Seitenlängen'],
      days: [
        ['Umfang', 'Die Kanten von Tischen und Büchern messen; alle Seiten addieren.'],
        [
          'Flächeninhalt',
          'Rechtecke mit Einheitsquadraten auslegen; zählen, dann Reihen × Spalten rechnen.',
        ],
        [
          'Die Formeln',
          'A = a × b und U = 2a + 2b.\n\n| Länge | Breite | Flächeninhalt | Umfang |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        ['Fehlende Seiten', 'Ein Beet hat 36 m² Fläche und ist 9 m lang. Wie breit ist es?'],
        [
          'Planungsaufgabe',
          'Ein Beet mit 24 m Umfang und möglichst großer Fläche planen: Mein bester Plan ist ___',
        ],
      ],
    },
    it: {
      name: 'Area e perimetro',
      description:
        'Misurare il contorno e l’interno dei rettangoli e usare le formule in problemi reali.',
      objective:
        'Gli alunni applicano le formule di area e perimetro del rettangolo per risolvere problemi reali, anche per trovare un lato mancante.',
      skills: ['Perimetro', 'Area in unità quadrate', 'Formule', 'Lati mancanti'],
      days: [
        ['Perimetro', 'Misurare i bordi di banchi e libri; sommare tutti i lati.'],
        [
          'Area',
          'Ricoprire rettangoli con quadretti unitari; contare, poi moltiplicare righe × colonne.',
        ],
        [
          'Le formule',
          'A = b × h e P = 2b + 2h.\n\n| Base | Altezza | Area | Perimetro |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        [
          'Lati mancanti',
          'Un orto ha un’area di 36 m² e una base di 9 m. Quanto misura l’altezza?',
        ],
        [
          'Sfida di progettazione',
          'Progettare un orto con perimetro di 24 m e l’area più grande: Il mio progetto migliore è ___',
        ],
      ],
    },
    zh: {
      name: '面积和周长',
      description: '量长方形的一周和内部，再用公式解决实际问题。',
      objective: '学生运用长方形的面积和周长公式解决实际问题，包括求未知的边长。',
      skills: ['周长', '用平方单位表示面积', '公式', '求未知边长'],
      days: [
        ['周长', '量课桌和书本的边；把所有边加起来。'],
        ['面积', '用单位正方形铺满长方形；先数，再用行数 × 列数。'],
        [
          '公式',
          'S = a × b，C = 2a + 2b。\n\n| 长 | 宽 | 面积 | 周长 |\n|---|---|---|---|\n| 6 | 4 | 24 | 20 |',
        ],
        ['求未知边', '一个菜园面积是 36 m²，长 9 m。宽是多少？'],
        ['设计挑战', '设计一个周长 24 m、面积最大的菜园：我最好的设计是 ___'],
      ],
    },
  },
};

const ecosystems: StarterTemplate = {
  id: 'ecosystems-food-chains',
  subject: 'science',
  grades: ['5'],
  standards: [],
  prStandards: ['5.B.CB2.EM.3', '5.B.CB1.IE.4', '5.B.CB2.CC.2'],
  activities: progression,
  text: {
    en: {
      name: 'Ecosystems and Food Chains',
      description: 'Follow energy from the sun through producers, consumers and decomposers.',
      objective:
        'Students model how matter and energy move among producers, consumers, decomposers and the environment, and propose ways to protect an ecosystem.',
      skills: [
        'Living and nonliving factors',
        'Food chains and webs',
        'Energy from the sun',
        'Protecting ecosystems',
      ],
      days: [
        [
          'What is an ecosystem?',
          'Explore the school yard or a local forest: list living and nonliving factors.',
        ],
        ['Food chains', 'Build a chain: sun → grass → grasshopper → lizard → hawk.'],
        [
          'Food webs and energy',
          'Connect chains into a web; trace the energy back to the sun.\n\n| Organism | Producer, consumer or decomposer |\n|---|---|',
        ],
        ['Decomposers', 'Observe a compost jar; explain how matter returns to the soil.'],
        ['Protect it', 'Design one way people can protect a local ecosystem: Our solution is ___'],
      ],
    },
    es: {
      name: 'Ecosistemas y cadenas alimentarias',
      description:
        'Seguir la energía del sol a través de productores, consumidores y descomponedores.',
      objective:
        'Los estudiantes modelan cómo se mueven la materia y la energía entre productores, consumidores, descomponedores y el ambiente, y proponen maneras de proteger un ecosistema.',
      skills: [
        'Factores bióticos y abióticos',
        'Cadenas y redes alimentarias',
        'La energía del sol',
        'Proteger los ecosistemas',
      ],
      days: [
        [
          '¿Qué es un ecosistema?',
          'Explorar el patio de la escuela o un bosque cercano: anotar factores bióticos y abióticos.',
        ],
        [
          'Cadenas alimentarias',
          'Armar una cadena: sol → hierba → saltamontes → lagartijo → guaraguao.',
        ],
        [
          'Redes alimentarias y energía',
          'Unir cadenas en una red; seguir la energía hasta el sol.\n\n| Organismo | Productor, consumidor o descomponedor |\n|---|---|',
        ],
        [
          'Descomponedores',
          'Observar un frasco de composta; explicar cómo la materia vuelve al suelo.',
        ],
        [
          'A protegerlo',
          'Diseñar una manera de proteger un ecosistema cercano: Nuestra solución es ___',
        ],
      ],
    },
    fr: {
      name: 'Écosystèmes et chaînes alimentaires',
      description:
        'Suivre l’énergie du soleil à travers les producteurs, les consommateurs et les décomposeurs.',
      objective:
        'Les élèves modélisent la circulation de la matière et de l’énergie entre producteurs, consommateurs, décomposeurs et milieu, et proposent des moyens de protéger un écosystème.',
      skills: [
        'Facteurs vivants et non vivants',
        'Chaînes et réseaux alimentaires',
        'L’énergie du soleil',
        'Protéger les écosystèmes',
      ],
      days: [
        [
          'Qu’est-ce qu’un écosystème ?',
          'Explorer la cour ou une forêt proche : noter les facteurs vivants et non vivants.',
        ],
        [
          'Chaînes alimentaires',
          'Construire une chaîne : soleil → herbe → sauterelle → lézard → buse.',
        ],
        [
          'Réseaux alimentaires et énergie',
          'Relier les chaînes en réseau ; remonter l’énergie jusqu’au soleil.\n\n| Être vivant | Producteur, consommateur ou décomposeur |\n|---|---|',
        ],
        [
          'Les décomposeurs',
          'Observer un bocal de compost ; expliquer comment la matière retourne au sol.',
        ],
        [
          'Le protéger',
          'Imaginer un moyen de protéger un écosystème proche : Notre solution est ___',
        ],
      ],
    },
    pt: {
      name: 'Ecossistemas e cadeias alimentares',
      description: 'Seguir a energia do sol pelos produtores, consumidores e decompositores.',
      objective:
        'Os alunos modelam como a matéria e a energia circulam entre produtores, consumidores, decompositores e o ambiente, e propõem formas de proteger um ecossistema.',
      skills: [
        'Fatores bióticos e abióticos',
        'Cadeias e teias alimentares',
        'A energia do sol',
        'Proteger os ecossistemas',
      ],
      days: [
        [
          'O que é um ecossistema?',
          'Explorar o pátio da escola ou uma mata próxima: listar fatores bióticos e abióticos.',
        ],
        ['Cadeias alimentares', 'Montar uma cadeia: sol → capim → gafanhoto → lagarto → gavião.'],
        [
          'Teias alimentares e energia',
          'Ligar cadeias numa teia; seguir a energia até o sol.\n\n| Ser vivo | Produtor, consumidor ou decompositor |\n|---|---|',
        ],
        [
          'Decompositores',
          'Observar um pote de compostagem; explicar como a matéria volta ao solo.',
        ],
        [
          'Vamos proteger',
          'Criar uma forma de proteger um ecossistema próximo: Nossa solução é ___',
        ],
      ],
    },
    de: {
      name: 'Ökosysteme und Nahrungsketten',
      description: 'Der Energie der Sonne über Erzeuger, Verbraucher und Zersetzer folgen.',
      objective:
        'Die Kinder stellen modellhaft dar, wie Stoffe und Energie zwischen Erzeugern, Verbrauchern, Zersetzern und Umwelt wandern, und schlagen vor, wie man ein Ökosystem schützt.',
      skills: [
        'Belebte und unbelebte Faktoren',
        'Nahrungsketten und -netze',
        'Energie von der Sonne',
        'Ökosysteme schützen',
      ],
      days: [
        [
          'Was ist ein Ökosystem?',
          'Schulhof oder nahen Wald erkunden: belebte und unbelebte Faktoren notieren.',
        ],
        ['Nahrungsketten', 'Eine Kette bauen: Sonne → Gras → Heuschrecke → Eidechse → Bussard.'],
        [
          'Nahrungsnetze und Energie',
          'Ketten zu einem Netz verbinden; die Energie bis zur Sonne zurückverfolgen.\n\n| Lebewesen | Erzeuger, Verbraucher oder Zersetzer |\n|---|---|',
        ],
        [
          'Zersetzer',
          'Ein Kompostglas beobachten; erklären, wie Stoffe in den Boden zurückkehren.',
        ],
        [
          'Schützen',
          'Eine Idee entwickeln, wie Menschen ein Ökosystem in der Nähe schützen können: Unsere Lösung ist ___',
        ],
      ],
    },
    it: {
      name: 'Ecosistemi e catene alimentari',
      description: 'Seguire l’energia del sole attraverso produttori, consumatori e decompositori.',
      objective:
        'Gli alunni rappresentano con un modello come materia ed energia passano tra produttori, consumatori, decompositori e ambiente, e propongono modi per proteggere un ecosistema.',
      skills: [
        'Fattori biotici e abiotici',
        'Catene e reti alimentari',
        'L’energia del sole',
        'Proteggere gli ecosistemi',
      ],
      days: [
        [
          'Che cos’è un ecosistema?',
          'Esplorare il cortile della scuola o un bosco vicino: elencare fattori biotici e abiotici.',
        ],
        [
          'Catene alimentari',
          'Costruire una catena: sole → erba → cavalletta → lucertola → poiana.',
        ],
        [
          'Reti alimentari ed energia',
          'Unire le catene in una rete; risalire con l’energia fino al sole.\n\n| Organismo | Produttore, consumatore o decompositore |\n|---|---|',
        ],
        [
          'Decompositori',
          'Osservare un barattolo di compost; spiegare come la materia torna al suolo.',
        ],
        [
          'Proteggiamolo',
          'Progettare un modo per proteggere un ecosistema vicino: La nostra soluzione è ___',
        ],
      ],
    },
    zh: {
      name: '生态系统和食物链',
      description: '追踪来自太阳的能量如何经过生产者、消费者和分解者。',
      objective:
        '学生用模型说明物质和能量如何在生产者、消费者、分解者和环境之间流动，并提出保护生态系统的方法。',
      skills: ['生物因素和非生物因素', '食物链和食物网', '来自太阳的能量', '保护生态系统'],
      days: [
        ['什么是生态系统？', '考察校园或附近的树林：列出生物因素和非生物因素。'],
        ['食物链', '搭一条食物链：太阳 → 草 → 蚱蜢 → 蜥蜴 → 鹰。'],
        [
          '食物网与能量',
          '把食物链连成食物网；把能量追溯到太阳。\n\n| 生物 | 生产者、消费者还是分解者 |\n|---|---|',
        ],
        ['分解者', '观察堆肥瓶；说明物质如何回到土壤。'],
        ['保护它', '设计一种保护附近生态系统的方法：我们的方案是 ___'],
      ],
    },
  },
};

const legends: StarterTemplate = {
  id: 'puerto-rican-legends',
  subject: 'spanish',
  grades: ['4'],
  standards: [],
  prStandards: ['4.LL.ICD.2', '4.LL.ICD.3', '4.LL.ICI.9', '4.AO.PC.5'],
  activities: progression,
  text: {
    en: {
      name: 'Puerto Rican Legends (Spanish class)',
      description: 'Read, retell and compare legends such as La garita del diablo and Guanina.',
      objective:
        'Students summarize a legend in sequence, describe its characters and conflict, compare themes across legends, and tell one aloud.',
      skills: [
        'Features of a legend',
        'Characters and conflict',
        'Summarizing in sequence',
        'Telling a story aloud',
      ],
      days: [
        ['What is a legend?', 'Compare legend, myth and tale; read La garita del diablo.'],
        [
          'Characters and conflict',
          'Describe the characters, the place and the problem with evidence from the text.',
        ],
        ['Retell it in order', 'Summary table.\n\n| Beginning | Middle | End |\n|---|---|---|'],
        [
          'Compare two legends',
          'Read Guanina; compare its theme and events with the first legend.',
        ],
        [
          'Storytellers',
          'Tell a legend from your family or town to the class: My legend is about ___',
        ],
      ],
    },
    es: {
      name: 'Leyendas puertorriqueñas',
      description: 'Leer, recontar y comparar leyendas como La garita del diablo y Guanina.',
      objective:
        'Los estudiantes resumen una leyenda en secuencia, describen sus personajes y su conflicto, comparan temas entre leyendas y narran una oralmente.',
      skills: [
        'Características de la leyenda',
        'Personajes y conflicto',
        'Resumir en secuencia',
        'Narrar oralmente',
      ],
      days: [
        ['¿Qué es una leyenda?', 'Comparar leyenda, mito y cuento; leer La garita del diablo.'],
        [
          'Personajes y conflicto',
          'Describir los personajes, el lugar y el problema con evidencia del texto.',
        ],
        [
          'Recontar en orden',
          'Tabla de resumen.\n\n| Inicio | Desarrollo | Desenlace |\n|---|---|---|',
        ],
        [
          'Comparar dos leyendas',
          'Leer Guanina; comparar su tema y sus sucesos con la primera leyenda.',
        ],
        [
          'Cuentacuentos',
          'Narrar a la clase una leyenda de tu familia o tu pueblo: Mi leyenda trata de ___',
        ],
      ],
    },
    fr: {
      name: 'Légendes portoricaines (cours d’espagnol)',
      description: 'Lire, raconter et comparer des légendes comme La garita del diablo et Guanina.',
      objective:
        'Les élèves résument une légende dans l’ordre, décrivent ses personnages et son conflit, comparent les thèmes de plusieurs légendes et en racontent une à l’oral.',
      skills: [
        'Les caractéristiques de la légende',
        'Personnages et conflit',
        'Résumer dans l’ordre',
        'Raconter à l’oral',
      ],
      days: [
        [
          'Qu’est-ce qu’une légende ?',
          'Comparer légende, mythe et conte ; lire La garita del diablo.',
        ],
        [
          'Personnages et conflit',
          'Décrire les personnages, le lieu et le problème avec des preuves du texte.',
        ],
        ['Raconter dans l’ordre', 'Tableau de résumé.\n\n| Début | Milieu | Fin |\n|---|---|---|'],
        [
          'Comparer deux légendes',
          'Lire Guanina ; comparer son thème et ses événements avec la première légende.',
        ],
        [
          'Conteurs',
          'Raconter à la classe une légende de sa famille ou de sa ville : Ma légende parle de ___',
        ],
      ],
    },
    pt: {
      name: 'Lendas porto-riquenhas (aula de espanhol)',
      description: 'Ler, recontar e comparar lendas como La garita del diablo e Guanina.',
      objective:
        'Os alunos resumem uma lenda em sequência, descrevem seus personagens e seu conflito, comparam temas entre lendas e contam uma oralmente.',
      skills: [
        'Características da lenda',
        'Personagens e conflito',
        'Resumir em sequência',
        'Contar oralmente',
      ],
      days: [
        ['O que é uma lenda?', 'Comparar lenda, mito e conto; ler La garita del diablo.'],
        [
          'Personagens e conflito',
          'Descrever os personagens, o lugar e o problema com evidências do texto.',
        ],
        ['Recontar em ordem', 'Tabela de resumo.\n\n| Início | Meio | Fim |\n|---|---|---|'],
        [
          'Comparar duas lendas',
          'Ler Guanina; comparar o tema e os acontecimentos com a primeira lenda.',
        ],
        [
          'Contadores de histórias',
          'Contar à turma uma lenda da sua família ou cidade: Minha lenda fala de ___',
        ],
      ],
    },
    de: {
      name: 'Puerto-ricanische Sagen (Spanischunterricht)',
      description:
        'Sagen wie La garita del diablo und Guanina lesen, nacherzählen und vergleichen.',
      objective:
        'Die Kinder fassen eine Sage in der richtigen Reihenfolge zusammen, beschreiben Figuren und Konflikt, vergleichen Themen verschiedener Sagen und erzählen eine mündlich.',
      skills: [
        'Merkmale einer Sage',
        'Figuren und Konflikt',
        'Der Reihe nach zusammenfassen',
        'Mündlich erzählen',
      ],
      days: [
        ['Was ist eine Sage?', 'Sage, Mythos und Märchen vergleichen; La garita del diablo lesen.'],
        ['Figuren und Konflikt', 'Figuren, Ort und Problem mit Belegen aus dem Text beschreiben.'],
        [
          'Der Reihe nach erzählen',
          'Tabelle zur Zusammenfassung.\n\n| Anfang | Mitte | Ende |\n|---|---|---|',
        ],
        [
          'Zwei Sagen vergleichen',
          'Guanina lesen; Thema und Ereignisse mit der ersten Sage vergleichen.',
        ],
        [
          'Geschichtenerzähler',
          'Der Klasse eine Sage aus der Familie oder dem Heimatort erzählen: Meine Sage handelt von ___',
        ],
      ],
    },
    it: {
      name: 'Leggende portoricane (lezione di spagnolo)',
      description:
        'Leggere, raccontare e confrontare leggende come La garita del diablo e Guanina.',
      objective:
        'Gli alunni riassumono una leggenda in sequenza, ne descrivono personaggi e conflitto, confrontano i temi di più leggende e ne raccontano una a voce.',
      skills: [
        'Caratteristiche della leggenda',
        'Personaggi e conflitto',
        'Riassumere in sequenza',
        'Raccontare a voce',
      ],
      days: [
        [
          'Che cos’è una leggenda?',
          'Confrontare leggenda, mito e fiaba; leggere La garita del diablo.',
        ],
        ['Personaggi e conflitto', 'Descrivere personaggi, luogo e problema con prove dal testo.'],
        [
          'Raccontare in ordine',
          'Tabella di riassunto.\n\n| Inizio | Svolgimento | Conclusione |\n|---|---|---|',
        ],
        [
          'Confrontare due leggende',
          'Leggere Guanina; confrontarne tema ed eventi con la prima leggenda.',
        ],
        [
          'Cantastorie',
          'Raccontare alla classe una leggenda della propria famiglia o del proprio paese: La mia leggenda parla di ___',
        ],
      ],
    },
    zh: {
      name: '波多黎各传说（西班牙语课）',
      description:
        '阅读、复述并比较《魔鬼岗亭》（La garita del diablo）和《瓜尼娜》（Guanina）等传说。',
      objective: '学生按顺序概括一则传说，描述人物和冲突，比较不同传说的主题，并口头讲述一则传说。',
      skills: ['传说的特点', '人物与冲突', '按顺序概括', '口头讲述'],
      days: [
        ['什么是传说？', '比较传说、神话和故事；阅读《魔鬼岗亭》。'],
        ['人物与冲突', '用文中的证据描述人物、地点和问题。'],
        ['按顺序复述', '概括表。\n\n| 开头 | 经过 | 结尾 |\n|---|---|---|'],
        ['比较两则传说', '阅读《瓜尼娜》；把它的主题和情节与第一则传说比较。'],
        ['小小讲述人', '向全班讲一则家里或家乡流传的传说：我的传说讲的是 ___'],
      ],
    },
  },
};

const dailyRoutine: StarterTemplate = {
  id: 'my-daily-routine',
  subject: 'english_language',
  grades: ['5'],
  standards: [],
  prStandards: ['5.LS.6.1', '5.LA.1.1c', '5.LA.1.1d'],
  activities: progression,
  text: {
    en: {
      name: 'My Daily Routine: the Simple Present (ESL)',
      description: 'Talk and write about daily routines with the simple present and time words.',
      objective:
        'Students describe daily routines using the simple present, correct subject-verb agreement and sequence words.',
      skills: ['Routine vocabulary', 'Simple present', 'He/she + -s', 'Sequence words'],
      days: [
        ['Routine words', 'Picture cards: wake up, brush my teeth, eat breakfast, go to school.'],
        ['I and he/she', 'I wake up at 6:00. She wakes up at 7:00. Circle the -s.'],
        [
          'First, then, finally',
          'Order a routine with sequence words.\n\n| Time | Activity |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        ['Interview a partner', 'What time do you get up? Write: My partner gets up at ___'],
        ['My routine', 'Present your routine to the class: Every morning I ___'],
      ],
    },
    es: {
      name: 'Mi rutina diaria: el presente simple (inglés)',
      description:
        'Hablar y escribir en inglés sobre la rutina diaria con el presente simple y palabras de tiempo.',
      objective:
        'Los estudiantes describen en inglés su rutina diaria usando el presente simple, la concordancia entre sujeto y verbo y palabras de secuencia.',
      skills: [
        'Vocabulario de la rutina',
        'Presente simple',
        'He/she + -s',
        'Palabras de secuencia',
      ],
      days: [
        [
          'Palabras de la rutina',
          'Tarjetas con dibujos: wake up, brush my teeth, eat breakfast, go to school.',
        ],
        ['I y he/she', 'I wake up at 6:00. She wakes up at 7:00. Encerrar la -s.'],
        [
          'First, then, finally',
          'Ordenar una rutina con palabras de secuencia.\n\n| Hora | Actividad |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        [
          'Entrevista a un compañero',
          'What time do you get up? Escribir: My partner gets up at ___',
        ],
        ['Mi rutina', 'Presentar tu rutina a la clase: Every morning I ___'],
      ],
    },
    fr: {
      name: 'Ma routine quotidienne : le présent simple (anglais)',
      description:
        'Parler et écrire en anglais sur sa routine avec le présent simple et les mots de temps.',
      objective:
        'Les élèves décrivent en anglais leur routine quotidienne avec le présent simple, l’accord sujet-verbe et les mots de séquence.',
      skills: ['Vocabulaire de la routine', 'Présent simple', 'He/she + -s', 'Mots de séquence'],
      days: [
        [
          'Les mots de la routine',
          'Cartes illustrées : wake up, brush my teeth, eat breakfast, go to school.',
        ],
        ['I et he/she', 'I wake up at 6:00. She wakes up at 7:00. Entourer le -s.'],
        [
          'First, then, finally',
          'Remettre une routine dans l’ordre avec des mots de séquence.\n\n| Heure | Activité |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        ['Interviewer un camarade', 'What time do you get up? Écrire : My partner gets up at ___'],
        ['Ma routine', 'Présenter sa routine à la classe : Every morning I ___'],
      ],
    },
    pt: {
      name: 'Minha rotina diária: o presente simples (inglês)',
      description:
        'Falar e escrever em inglês sobre a rotina com o presente simples e palavras de tempo.',
      objective:
        'Os alunos descrevem em inglês sua rotina diária usando o presente simples, a concordância entre sujeito e verbo e palavras de sequência.',
      skills: ['Vocabulário da rotina', 'Presente simples', 'He/she + -s', 'Palavras de sequência'],
      days: [
        [
          'Palavras da rotina',
          'Cartões com figuras: wake up, brush my teeth, eat breakfast, go to school.',
        ],
        ['I e he/she', 'I wake up at 6:00. She wakes up at 7:00. Circular o -s.'],
        [
          'First, then, finally',
          'Ordenar uma rotina com palavras de sequência.\n\n| Hora | Atividade |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        ['Entrevistar um colega', 'What time do you get up? Escrever: My partner gets up at ___'],
        ['Minha rotina', 'Apresentar sua rotina à turma: Every morning I ___'],
      ],
    },
    de: {
      name: 'Mein Tagesablauf: das Simple Present (Englisch)',
      description:
        'Auf Englisch mit dem Simple Present und Zeitwörtern über den Tagesablauf sprechen und schreiben.',
      objective:
        'Die Kinder beschreiben auf Englisch ihren Tagesablauf mit dem Simple Present, der richtigen Verbform zum Subjekt und Reihenfolgewörtern.',
      skills: ['Wortschatz zum Tagesablauf', 'Simple Present', 'He/she + -s', 'Reihenfolgewörter'],
      days: [
        [
          'Wörter zum Tagesablauf',
          'Bildkarten: wake up, brush my teeth, eat breakfast, go to school.',
        ],
        ['I und he/she', 'I wake up at 6:00. She wakes up at 7:00. Das -s einkreisen.'],
        [
          'First, then, finally',
          'Einen Tagesablauf mit Reihenfolgewörtern ordnen.\n\n| Uhrzeit | Tätigkeit |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        ['Partnerinterview', 'What time do you get up? Schreiben: My partner gets up at ___'],
        ['Mein Tagesablauf', 'Den eigenen Tagesablauf der Klasse vorstellen: Every morning I ___'],
      ],
    },
    it: {
      name: 'La mia giornata: il present simple (inglese)',
      description:
        'Parlare e scrivere in inglese della propria giornata con il present simple e le parole di tempo.',
      objective:
        'Gli alunni descrivono in inglese la propria routine quotidiana usando il present simple, l’accordo tra soggetto e verbo e le parole di sequenza.',
      skills: ['Lessico della routine', 'Present simple', 'He/she + -s', 'Parole di sequenza'],
      days: [
        [
          'Le parole della routine',
          'Carte illustrate: wake up, brush my teeth, eat breakfast, go to school.',
        ],
        ['I e he/she', 'I wake up at 6:00. She wakes up at 7:00. Cerchiare la -s.'],
        [
          'First, then, finally',
          'Mettere in ordine una routine con le parole di sequenza.\n\n| Ora | Attività |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        [
          'Intervista a un compagno',
          'What time do you get up? Scrivere: My partner gets up at ___',
        ],
        ['La mia routine', 'Presentare la propria routine alla classe: Every morning I ___'],
      ],
    },
    zh: {
      name: '我的日常作息：一般现在时（英语）',
      description: '用一般现在时和时间词，用英语说一说、写一写日常作息。',
      objective: '学生用一般现在时、正确的主谓一致和表示顺序的词，用英语描述日常作息。',
      skills: ['作息词汇', '一般现在时', 'He/she + -s', '顺序词'],
      days: [
        ['作息词汇', '图片卡：wake up, brush my teeth, eat breakfast, go to school。'],
        ['I 和 he/she', 'I wake up at 6:00. She wakes up at 7:00. 圈出 -s。'],
        [
          'First, then, finally',
          '用顺序词排列作息。\n\n| 时间 | 活动 |\n|---|---|\n| 6:00 | I wake up. |',
        ],
        ['采访同伴', 'What time do you get up? 写下：My partner gets up at ___'],
        ['我的作息', '向全班介绍自己的作息：Every morning I ___'],
      ],
    },
  },
};

export const upperElementaryStarters: readonly StarterTemplate[] = [
  mainIdea,
  areaPerimeter,
  ecosystems,
  legends,
  dailyRoutine,
];
