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

export const highSchoolStarters: readonly StarterTemplate[] = [linearEquations];
