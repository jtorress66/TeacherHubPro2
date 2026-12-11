import type { StarterTemplate } from '../starter-templates.ts';
import { progression } from './progression.ts';

// Kindergarten to grade 2.

const counting: StarterTemplate = {
  id: 'counting-to-20',
  subject: 'math',
  grades: ['K'],
  standards: [
    'CCSS.Math.Content.K.CC.A.3',
    'CCSS.Math.Content.K.CC.B.4',
    'CCSS.Math.Content.K.CC.B.5',
  ],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Counting to 20',
      description: 'Count objects, match numbers to amounts and write numerals to 20.',
      objective: 'Students count up to 20 objects, say how many there are, and write the numeral.',
      skills: ['One-to-one counting', 'How many?', 'Writing numerals 0–20'],
      days: [
        [
          'Count and touch',
          'Count classroom objects, touching each one once.\n\nSong: counting to 20',
        ],
        ['How many?', 'The last number we say tells how many. Count bears in cups.'],
        [
          'Write the numbers',
          'Trace and write 0–10, then 11–20.\n\n| Picture | Number |\n|---|---|\n| ●●● | 3 |',
        ],
        ['Count and match', 'Match cards with dots to number cards; play in pairs.'],
        ['Counting show', 'Each child counts a set and writes how many: I counted ___'],
      ],
    },
    es: {
      name: 'Contar hasta 20',
      description: 'Contar objetos, relacionar números con cantidades y escribir números hasta 20.',
      objective:
        'Los estudiantes cuentan hasta 20 objetos, dicen cuántos hay y escriben el número.',
      skills: ['Contar uno a uno', '¿Cuántos hay?', 'Escribir números del 0 al 20'],
      days: [
        [
          'Contar y tocar',
          'Contar objetos del salón tocando cada uno una sola vez.\n\nCanción: contar hasta 20',
        ],
        ['¿Cuántos hay?', 'El último número que decimos dice cuántos hay. Contar ositos en vasos.'],
        [
          'Escribir los números',
          'Trazar y escribir del 0 al 10 y luego del 11 al 20.\n\n| Dibujo | Número |\n|---|---|\n| ●●● | 3 |',
        ],
        [
          'Contar y emparejar',
          'Emparejar tarjetas de puntos con tarjetas de números; jugar en parejas.',
        ],
        ['Muestra de conteo', 'Cada niño cuenta un grupo y escribe cuántos hay: Conté ___'],
      ],
    },
    fr: {
      name: 'Compter jusqu’à 20',
      description:
        'Compter des objets, associer nombres et quantités, écrire les nombres jusqu’à 20.',
      objective:
        'Les élèves comptent jusqu’à 20 objets, disent combien il y en a et écrivent le nombre.',
      skills: ['Compter un à un', 'Combien y en a-t-il ?', 'Écrire les nombres de 0 à 20'],
      days: [
        [
          'Compter et toucher',
          'Compter des objets de la classe en touchant chacun une seule fois.\n\nComptine : compter jusqu’à 20',
        ],
        [
          'Combien ?',
          'Le dernier nombre dit indique combien il y en a. Compter des oursons dans des gobelets.',
        ],
        [
          'Écrire les nombres',
          'Tracer et écrire de 0 à 10, puis de 11 à 20.\n\n| Dessin | Nombre |\n|---|---|\n| ●●● | 3 |',
        ],
        [
          'Compter et associer',
          'Associer des cartes à points aux cartes-nombres ; jouer en binôme.',
        ],
        [
          'Spectacle du comptage',
          'Chaque enfant compte une collection et écrit combien : J’ai compté ___',
        ],
      ],
    },
    pt: {
      name: 'Contar até 20',
      description: 'Contar objetos, relacionar números a quantidades e escrever números até 20.',
      objective: 'Os alunos contam até 20 objetos, dizem quantos são e escrevem o número.',
      skills: ['Contar um a um', 'Quantos são?', 'Escrever os números de 0 a 20'],
      days: [
        [
          'Contar e tocar',
          'Contar objetos da sala tocando cada um uma só vez.\n\nMúsica: contar até 20',
        ],
        [
          'Quantos são?',
          'O último número que dizemos mostra quantos são. Contar ursinhos em copos.',
        ],
        [
          'Escrever os números',
          'Cobrir e escrever de 0 a 10, depois de 11 a 20.\n\n| Desenho | Número |\n|---|---|\n| ●●● | 3 |',
        ],
        [
          'Contar e combinar',
          'Combinar cartões de pontos com cartões de números; jogar em duplas.',
        ],
        ['Mostra de contagem', 'Cada criança conta um grupo e escreve quantos são: Eu contei ___'],
      ],
    },
    de: {
      name: 'Zählen bis 20',
      description: 'Dinge zählen, Zahlen und Mengen zuordnen und Ziffern bis 20 schreiben.',
      objective:
        'Die Kinder zählen bis zu 20 Dinge, sagen, wie viele es sind, und schreiben die Zahl.',
      skills: ['Eins-zu-eins-Zählen', 'Wie viele?', 'Zahlen von 0 bis 20 schreiben'],
      days: [
        [
          'Zählen und tippen',
          'Gegenstände im Klassenzimmer zählen und jeden genau einmal antippen.\n\nLied: Zählen bis 20',
        ],
        [
          'Wie viele?',
          'Die letzte genannte Zahl sagt, wie viele es sind. Bären in Bechern zählen.',
        ],
        [
          'Zahlen schreiben',
          'Die Zahlen 0–10 und dann 11–20 nachspuren und schreiben.\n\n| Bild | Zahl |\n|---|---|\n| ●●● | 3 |',
        ],
        ['Zählen und zuordnen', 'Punktekarten den Zahlenkarten zuordnen; zu zweit spielen.'],
        ['Zählschau', 'Jedes Kind zählt eine Menge und schreibt, wie viele: Ich habe ___ gezählt'],
      ],
    },
    it: {
      name: 'Contare fino a 20',
      description: 'Contare oggetti, abbinare numeri e quantità e scrivere i numeri fino a 20.',
      objective: 'Gli alunni contano fino a 20 oggetti, dicono quanti sono e scrivono il numero.',
      skills: ['Contare uno a uno', 'Quanti sono?', 'Scrivere i numeri da 0 a 20'],
      days: [
        [
          'Contare e toccare',
          'Contare gli oggetti della classe toccandoli una sola volta.\n\nCanzone: contare fino a 20',
        ],
        [
          'Quanti sono?',
          'L’ultimo numero detto indica quanti sono. Contare orsetti nei bicchieri.',
        ],
        [
          'Scrivere i numeri',
          'Ripassare e scrivere da 0 a 10, poi da 11 a 20.\n\n| Disegno | Numero |\n|---|---|\n| ●●● | 3 |',
        ],
        [
          'Contare e abbinare',
          'Abbinare carte con i pallini alle carte con i numeri; giocare a coppie.',
        ],
        [
          'Mostra del conteggio',
          'Ogni bambino conta un gruppo e scrive quanti sono: Ho contato ___',
        ],
      ],
    },
    zh: {
      name: '数到 20',
      description: '数物体、把数和数量对应起来，并写出 20 以内的数。',
      objective: '学生能数出最多 20 个物体，说出有多少个，并写出这个数。',
      skills: ['一一对应地数', '有多少个？', '书写 0–20'],
      days: [
        ['边数边点', '数教室里的物品，每个只点一次。\n\n儿歌：数到 20'],
        ['有多少个？', '最后数到的数就是总数。数杯子里的小熊。'],
        ['写数字', '描写 0–10，再写 11–20。\n\n| 图 | 数 |\n|---|---|\n| ●●● | 3 |'],
        ['数一数、连一连', '把点子卡和数字卡配对；两人一组游戏。'],
        ['数数展示', '每个孩子数一组物品并写出数量：我数了 ___'],
      ],
    },
  },
};

const shortVowels: StarterTemplate = {
  id: 'short-vowels-cvc',
  subject: 'ela',
  grades: ['1'],
  standards: ['CCSS.ELA-Literacy.RF.1.2b', 'CCSS.ELA-Literacy.RF.1.3b'],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Short Vowels and CVC Words',
      description: 'Blend and read three-letter words such as cat, pig and sun.',
      objective:
        'Students blend sounds to say and read one-syllable consonant-vowel-consonant words.',
      skills: ['Short vowel sounds', 'Blending sounds', 'Reading CVC words'],
      days: [
        ['Short a', 'Picture sort: cat, hat, map. Tap each sound: c-a-t.'],
        ['Short i and o', 'Blend with sound boxes: p-i-g, d-o-g, h-o-t.'],
        [
          'Short u and e',
          'Word building with letter tiles.\n\n| Start | Vowel | End | Word |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Word families', 'Change one letter: cat → hat → hot → hut.'],
        ['Read it!', 'Decodable sentence: The pig is in the mud. Read to a partner.'],
      ],
    },
    es: {
      name: 'Vocales cortas y palabras CVC (inglés)',
      description: 'Unir sonidos y leer palabras en inglés de tres letras como cat, pig y sun.',
      objective:
        'Los estudiantes unen sonidos para decir y leer palabras en inglés de una sílaba con consonante, vocal y consonante.',
      skills: ['Sonidos de las vocales cortas', 'Unir sonidos', 'Leer palabras CVC'],
      days: [
        ['La a corta', 'Clasificar dibujos: cat, hat, map. Marcar cada sonido: c-a-t.'],
        ['La i y la o cortas', 'Unir sonidos con cajas de sonidos: p-i-g, d-o-g, h-o-t.'],
        [
          'La u y la e cortas',
          'Formar palabras con fichas de letras.\n\n| Inicio | Vocal | Final | Palabra |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Familias de palabras', 'Cambiar una letra: cat → hat → hot → hut.'],
        ['¡A leer!', 'Oración decodificable: The pig is in the mud. Leer a un compañero.'],
      ],
    },
    fr: {
      name: 'Voyelles brèves et mots CVC (anglais)',
      description:
        'Fusionner les sons et lire des mots anglais de trois lettres comme cat, pig et sun.',
      objective:
        'Les élèves fusionnent les sons pour dire et lire des mots anglais d’une syllabe consonne-voyelle-consonne.',
      skills: ['Sons des voyelles brèves', 'Fusionner les sons', 'Lire des mots CVC'],
      days: [
        ['Le a bref', 'Tri d’images : cat, hat, map. Taper chaque son : c-a-t.'],
        ['Les i et o brefs', 'Fusionner avec des boîtes à sons : p-i-g, d-o-g, h-o-t.'],
        [
          'Les u et e brefs',
          'Construire des mots avec des lettres mobiles.\n\n| Début | Voyelle | Fin | Mot |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Familles de mots', 'Changer une lettre : cat → hat → hot → hut.'],
        ['À toi de lire !', 'Phrase déchiffrable : The pig is in the mud. Lire à un camarade.'],
      ],
    },
    pt: {
      name: 'Vogais curtas e palavras CVC (inglês)',
      description: 'Juntar sons e ler palavras em inglês de três letras como cat, pig e sun.',
      objective:
        'Os alunos juntam sons para dizer e ler palavras em inglês de uma sílaba com consoante, vogal e consoante.',
      skills: ['Sons das vogais curtas', 'Juntar sons', 'Ler palavras CVC'],
      days: [
        ['O a curto', 'Classificar figuras: cat, hat, map. Marcar cada som: c-a-t.'],
        ['O i e o o curtos', 'Juntar sons com caixas de sons: p-i-g, d-o-g, h-o-t.'],
        [
          'O u e o e curtos',
          'Formar palavras com fichas de letras.\n\n| Início | Vogal | Fim | Palavra |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Famílias de palavras', 'Trocar uma letra: cat → hat → hot → hut.'],
        ['Vamos ler!', 'Frase decodificável: The pig is in the mud. Ler para um colega.'],
      ],
    },
    de: {
      name: 'Kurze Vokale und KVK-Wörter (Englisch)',
      description:
        'Laute verbinden und englische Wörter mit drei Buchstaben wie cat, pig und sun lesen.',
      objective:
        'Die Kinder verbinden Laute, um einsilbige englische Wörter aus Konsonant, Vokal und Konsonant zu sprechen und zu lesen.',
      skills: ['Kurze Vokallaute', 'Laute verbinden', 'KVK-Wörter lesen'],
      days: [
        ['Kurzes a', 'Bilder sortieren: cat, hat, map. Jeden Laut antippen: c-a-t.'],
        ['Kurzes i und o', 'Mit Lautkästchen verbinden: p-i-g, d-o-g, h-o-t.'],
        [
          'Kurzes u und e',
          'Wörter mit Buchstabenkärtchen bauen.\n\n| Anfang | Vokal | Ende | Wort |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Wortfamilien', 'Einen Buchstaben tauschen: cat → hat → hot → hut.'],
        ['Lies vor!', 'Lesbarer Satz: The pig is in the mud. Einem Partner vorlesen.'],
      ],
    },
    it: {
      name: 'Vocali brevi e parole CVC (inglese)',
      description: 'Fondere i suoni e leggere parole inglesi di tre lettere come cat, pig e sun.',
      objective:
        'Gli alunni fondono i suoni per dire e leggere parole inglesi di una sillaba consonante-vocale-consonante.',
      skills: ['Suoni delle vocali brevi', 'Fondere i suoni', 'Leggere parole CVC'],
      days: [
        ['La a breve', 'Classificare immagini: cat, hat, map. Battere ogni suono: c-a-t.'],
        ['La i e la o brevi', 'Fondere i suoni con le caselle dei suoni: p-i-g, d-o-g, h-o-t.'],
        [
          'La u e la e brevi',
          'Costruire parole con le tessere delle lettere.\n\n| Inizio | Vocale | Fine | Parola |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['Famiglie di parole', 'Cambiare una lettera: cat → hat → hot → hut.'],
        ['Leggi tu!', 'Frase decodificabile: The pig is in the mud. Leggerla a un compagno.'],
      ],
    },
    zh: {
      name: '英语短元音和 CVC 单词',
      description: '拼读 cat、pig、sun 等三个字母的英语单词。',
      objective: '学生把音素拼合起来，说出并读出“辅音—元音—辅音”结构的单音节英语单词。',
      skills: ['短元音', '拼合音素', '读 CVC 单词'],
      days: [
        ['短元音 a', '图片分类：cat、hat、map。拍出每个音：c-a-t。'],
        ['短元音 i 和 o', '用音素格拼读：p-i-g、d-o-g、h-o-t。'],
        [
          '短元音 u 和 e',
          '用字母卡拼单词。\n\n| 开头 | 元音 | 结尾 | 单词 |\n|---|---|---|---|\n| s | u | n | sun |',
        ],
        ['单词家族', '换一个字母：cat → hat → hot → hut。'],
        ['读一读！', '可解码句子：The pig is in the mud. 读给同伴听。'],
      ],
    },
  },
};

const adding: StarterTemplate = {
  id: 'adding-within-100',
  subject: 'math',
  grades: ['2'],
  standards: [
    'CCSS.Math.Content.2.NBT.B.5',
    'CCSS.Math.Content.2.OA.B.2',
    'CCSS.Math.Content.2.OA.A.1',
  ],
  prStandards: [],
  activities: progression,
  text: {
    en: {
      name: 'Adding and Subtracting Within 100',
      description: 'Place value strategies and word problems with tens and ones.',
      objective:
        'Students add and subtract within 100 using place value and solve one- and two-step word problems.',
      skills: [
        'Tens and ones',
        'Adding with place value',
        'Subtracting with place value',
        'Word problems',
      ],
      days: [
        ['Tens and ones', 'Build numbers with base-ten blocks: 47 = 4 tens and 7 ones.'],
        [
          'Adding tens and ones',
          'Add tens, then ones: 35 + 24.\n\n| Tens | Ones |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        ['Subtracting', 'Take away tens, then ones: 68 − 25. Check by adding.'],
        ['Word problems', 'Draw a bar model, write the number sentence, solve.'],
        ['Problem solvers', 'Two-step story problem in pairs and exit ticket: I solved it by ___'],
      ],
    },
    es: {
      name: 'Sumar y restar hasta 100',
      description: 'Estrategias de valor posicional y problemas verbales con decenas y unidades.',
      objective:
        'Los estudiantes suman y restan hasta 100 usando el valor posicional y resuelven problemas verbales de uno y dos pasos.',
      skills: [
        'Decenas y unidades',
        'Sumar con valor posicional',
        'Restar con valor posicional',
        'Problemas verbales',
      ],
      days: [
        [
          'Decenas y unidades',
          'Formar números con bloques de base diez: 47 = 4 decenas y 7 unidades.',
        ],
        [
          'Sumar decenas y unidades',
          'Sumar decenas y luego unidades: 35 + 24.\n\n| Decenas | Unidades |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        ['Restar', 'Quitar decenas y luego unidades: 68 − 25. Comprobar sumando.'],
        [
          'Problemas verbales',
          'Dibujar un modelo de barras, escribir la oración numérica y resolver.',
        ],
        [
          'Resolvemos problemas',
          'Problema de dos pasos en parejas y boleto de salida: Lo resolví así ___',
        ],
      ],
    },
    fr: {
      name: 'Additionner et soustraire jusqu’à 100',
      description: 'Stratégies de numération et problèmes avec des dizaines et des unités.',
      objective:
        'Les élèves additionnent et soustraient jusqu’à 100 grâce à la numération et résolvent des problèmes à une ou deux étapes.',
      skills: [
        'Dizaines et unités',
        'Additionner avec la numération',
        'Soustraire avec la numération',
        'Problèmes',
      ],
      days: [
        [
          'Dizaines et unités',
          'Représenter des nombres avec du matériel base dix : 47 = 4 dizaines et 7 unités.',
        ],
        [
          'Additionner dizaines et unités',
          'Ajouter les dizaines, puis les unités : 35 + 24.\n\n| Dizaines | Unités |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        [
          'Soustraire',
          'Retirer les dizaines, puis les unités : 68 − 25. Vérifier par une addition.',
        ],
        ['Problèmes', 'Dessiner un modèle en barres, écrire l’opération, résoudre.'],
        [
          'Résoudre des problèmes',
          'Problème à deux étapes en binôme et billet de sortie : J’ai résolu en ___',
        ],
      ],
    },
    pt: {
      name: 'Somar e subtrair até 100',
      description: 'Estratégias de valor posicional e problemas com dezenas e unidades.',
      objective:
        'Os alunos somam e subtraem até 100 usando o valor posicional e resolvem problemas de uma e duas etapas.',
      skills: [
        'Dezenas e unidades',
        'Somar com valor posicional',
        'Subtrair com valor posicional',
        'Problemas',
      ],
      days: [
        ['Dezenas e unidades', 'Formar números com material dourado: 47 = 4 dezenas e 7 unidades.'],
        [
          'Somar dezenas e unidades',
          'Somar as dezenas e depois as unidades: 35 + 24.\n\n| Dezenas | Unidades |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        ['Subtrair', 'Tirar as dezenas e depois as unidades: 68 − 25. Conferir somando.'],
        ['Problemas', 'Desenhar um modelo de barras, escrever a sentença matemática e resolver.'],
        [
          'Resolvendo problemas',
          'Problema de duas etapas em duplas e bilhete de saída: Resolvi assim ___',
        ],
      ],
    },
    de: {
      name: 'Addieren und Subtrahieren bis 100',
      description: 'Stellenwert-Strategien und Sachaufgaben mit Zehnern und Einern.',
      objective:
        'Die Kinder addieren und subtrahieren bis 100 mithilfe des Stellenwerts und lösen ein- und zweischrittige Sachaufgaben.',
      skills: [
        'Zehner und Einer',
        'Addieren mit Stellenwert',
        'Subtrahieren mit Stellenwert',
        'Sachaufgaben',
      ],
      days: [
        [
          'Zehner und Einer',
          'Zahlen mit Zehnerstangen und Einerwürfeln legen: 47 = 4 Zehner und 7 Einer.',
        ],
        [
          'Zehner und Einer addieren',
          'Erst die Zehner, dann die Einer addieren: 35 + 24.\n\n| Zehner | Einer |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        ['Subtrahieren', 'Erst die Zehner, dann die Einer abziehen: 68 − 25. Mit Addition prüfen.'],
        ['Sachaufgaben', 'Ein Streifenmodell zeichnen, die Rechnung aufschreiben, lösen.'],
        [
          'Rechenprofis',
          'Zweischrittige Sachaufgabe zu zweit und Abschlusskarte: Ich habe es so gelöst: ___',
        ],
      ],
    },
    it: {
      name: 'Addizioni e sottrazioni entro il 100',
      description: 'Strategie con il valore posizionale e problemi con decine e unità.',
      objective:
        'Gli alunni addizionano e sottraggono entro il 100 usando il valore posizionale e risolvono problemi a uno e due passaggi.',
      skills: [
        'Decine e unità',
        'Addizionare con il valore posizionale',
        'Sottrarre con il valore posizionale',
        'Problemi',
      ],
      days: [
        [
          'Decine e unità',
          'Costruire numeri con i blocchi in base dieci: 47 = 4 decine e 7 unità.',
        ],
        [
          'Addizionare decine e unità',
          'Sommare prima le decine, poi le unità: 35 + 24.\n\n| Decine | Unità |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        [
          'Sottrarre',
          'Togliere prima le decine, poi le unità: 68 − 25. Verificare con un’addizione.',
        ],
        ['Problemi', 'Disegnare un modello a barre, scrivere l’operazione e risolvere.'],
        [
          'Risolviamo problemi',
          'Problema a due passaggi a coppie e biglietto di uscita: L’ho risolto così ___',
        ],
      ],
    },
    zh: {
      name: '100 以内的加减法',
      description: '用位值策略解决含十位和个位的应用题。',
      objective: '学生运用位值计算 100 以内的加减法，并解决一步和两步应用题。',
      skills: ['十位和个位', '按位值做加法', '按位值做减法', '应用题'],
      days: [
        ['十位和个位', '用十进制积木表示数：47 = 4 个十和 7 个一。'],
        [
          '十位个位分别相加',
          '先加十位，再加个位：35 + 24。\n\n| 十位 | 个位 |\n|---|---|\n| 3 + 2 | 5 + 4 |',
        ],
        ['减法', '先减十位，再减个位：68 − 25。用加法验算。'],
        ['应用题', '画线段图，写出算式，再解答。'],
        ['解题小能手', '两人合作解两步应用题，出门条：我是这样解的 ___'],
      ],
    },
  },
};

const plantsAndAnimals: StarterTemplate = {
  id: 'plants-and-animals',
  subject: 'science',
  grades: ['1'],
  standards: [],
  prStandards: ['1.B.CB1.EM.2', '1.B.CB3.EM.1'],
  activities: progression,
  text: {
    en: {
      name: 'What Plants and Animals Need',
      description: 'Observe living things and find out what they need to live and grow.',
      objective:
        'Students observe and describe what plants and animals need to survive and group them by how they are alike and different.',
      skills: ['Observing', 'Needs of living things', 'Sorting and grouping'],
      days: [
        ['Living or not living?', 'Nature walk; sort pictures into living and not living.'],
        ['What plants need', 'Plant two beans: one with water and light, one without. Predict.'],
        [
          'What animals need',
          'Food, water, air and shelter.\n\n| Animal | Food | Home |\n|---|---|---|\n| Bird | Seeds | Nest |',
        ],
        ['Alike and different', 'Group plants and animals by parts: legs, leaves, wings, roots.'],
        ['Our observations', 'Check the bean plants and draw what changed: My plant needs ___'],
      ],
    },
    es: {
      name: 'Lo que necesitan las plantas y los animales',
      description: 'Observar seres vivos y descubrir lo que necesitan para vivir y crecer.',
      objective:
        'Los estudiantes observan y describen lo que necesitan las plantas y los animales para sobrevivir y los agrupan según sus semejanzas y diferencias.',
      skills: ['Observar', 'Necesidades de los seres vivos', 'Clasificar y agrupar'],
      days: [
        ['¿Vivo o no vivo?', 'Caminata por la naturaleza; clasificar dibujos en vivos y no vivos.'],
        [
          'Lo que necesitan las plantas',
          'Sembrar dos habichuelas: una con agua y luz, otra sin ellas. Predecir.',
        ],
        [
          'Lo que necesitan los animales',
          'Alimento, agua, aire y refugio.\n\n| Animal | Alimento | Hogar |\n|---|---|---|\n| Pájaro | Semillas | Nido |',
        ],
        [
          'Semejanzas y diferencias',
          'Agrupar plantas y animales por sus partes: patas, hojas, alas, raíces.',
        ],
        [
          'Nuestras observaciones',
          'Revisar las plantas y dibujar lo que cambió: Mi planta necesita ___',
        ],
      ],
    },
    fr: {
      name: 'Les besoins des plantes et des animaux',
      description:
        'Observer des êtres vivants et découvrir ce dont ils ont besoin pour vivre et grandir.',
      objective:
        'Les élèves observent et décrivent les besoins des plantes et des animaux pour survivre et les classent selon leurs ressemblances et différences.',
      skills: ['Observer', 'Les besoins des êtres vivants', 'Trier et classer'],
      days: [
        ['Vivant ou non vivant ?', 'Sortie nature ; trier des images en vivant et non vivant.'],
        [
          'Les besoins des plantes',
          'Planter deux haricots : l’un avec eau et lumière, l’autre sans. Prédire.',
        ],
        [
          'Les besoins des animaux',
          'Nourriture, eau, air et abri.\n\n| Animal | Nourriture | Abri |\n|---|---|---|\n| Oiseau | Graines | Nid |',
        ],
        [
          'Ressemblances et différences',
          'Classer plantes et animaux selon leurs parties : pattes, feuilles, ailes, racines.',
        ],
        [
          'Nos observations',
          'Observer les haricots et dessiner ce qui a changé : Ma plante a besoin de ___',
        ],
      ],
    },
    pt: {
      name: 'Do que as plantas e os animais precisam',
      description: 'Observar seres vivos e descobrir do que precisam para viver e crescer.',
      objective:
        'Os alunos observam e descrevem do que plantas e animais precisam para sobreviver e os agrupam pelas semelhanças e diferenças.',
      skills: ['Observar', 'Necessidades dos seres vivos', 'Classificar e agrupar'],
      days: [
        ['Vivo ou não vivo?', 'Passeio pela natureza; classificar figuras em vivos e não vivos.'],
        [
          'Do que as plantas precisam',
          'Plantar dois feijões: um com água e luz, outro sem. Prever.',
        ],
        [
          'Do que os animais precisam',
          'Alimento, água, ar e abrigo.\n\n| Animal | Alimento | Casa |\n|---|---|---|\n| Pássaro | Sementes | Ninho |',
        ],
        [
          'Semelhanças e diferenças',
          'Agrupar plantas e animais pelas partes: patas, folhas, asas, raízes.',
        ],
        [
          'Nossas observações',
          'Olhar os feijões e desenhar o que mudou: Minha planta precisa de ___',
        ],
      ],
    },
    de: {
      name: 'Was Pflanzen und Tiere brauchen',
      description: 'Lebewesen beobachten und herausfinden, was sie zum Leben und Wachsen brauchen.',
      objective:
        'Die Kinder beobachten und beschreiben, was Pflanzen und Tiere zum Überleben brauchen, und ordnen sie nach Gemeinsamkeiten und Unterschieden.',
      skills: ['Beobachten', 'Was Lebewesen brauchen', 'Sortieren und ordnen'],
      days: [
        [
          'Lebendig oder nicht?',
          'Naturspaziergang; Bilder nach lebendig und nicht lebendig sortieren.',
        ],
        [
          'Was Pflanzen brauchen',
          'Zwei Bohnen pflanzen: eine mit Wasser und Licht, eine ohne. Vermuten.',
        ],
        [
          'Was Tiere brauchen',
          'Nahrung, Wasser, Luft und Unterschlupf.\n\n| Tier | Nahrung | Zuhause |\n|---|---|---|\n| Vogel | Samen | Nest |',
        ],
        [
          'Gleich und verschieden',
          'Pflanzen und Tiere nach Teilen ordnen: Beine, Blätter, Flügel, Wurzeln.',
        ],
        [
          'Unsere Beobachtungen',
          'Die Bohnen ansehen und zeichnen, was sich verändert hat: Meine Pflanze braucht ___',
        ],
      ],
    },
    it: {
      name: 'Di che cosa hanno bisogno piante e animali',
      description:
        'Osservare gli esseri viventi e scoprire di che cosa hanno bisogno per vivere e crescere.',
      objective:
        'Gli alunni osservano e descrivono di che cosa hanno bisogno piante e animali per sopravvivere e li raggruppano per somiglianze e differenze.',
      skills: ['Osservare', 'I bisogni degli esseri viventi', 'Classificare e raggruppare'],
      days: [
        [
          'Vivente o non vivente?',
          'Passeggiata nella natura; classificare immagini in viventi e non viventi.',
        ],
        [
          'I bisogni delle piante',
          'Seminare due fagioli: uno con acqua e luce, l’altro senza. Fare previsioni.',
        ],
        [
          'I bisogni degli animali',
          'Cibo, acqua, aria e riparo.\n\n| Animale | Cibo | Casa |\n|---|---|---|\n| Uccello | Semi | Nido |',
        ],
        ['Uguali e diversi', 'Raggruppare piante e animali per parti: zampe, foglie, ali, radici.'],
        [
          'Le nostre osservazioni',
          'Controllare i fagioli e disegnare che cosa è cambiato: La mia pianta ha bisogno di ___',
        ],
      ],
    },
    zh: {
      name: '植物和动物需要什么',
      description: '观察生物，了解它们生存和生长需要什么。',
      objective: '学生观察并描述植物和动物生存所需的条件，并按相同点和不同点给它们分类。',
      skills: ['观察', '生物的需要', '分类与归组'],
      days: [
        ['有生命还是无生命？', '自然散步；把图片分成有生命和无生命两类。'],
        ['植物需要什么', '种两颗豆子：一颗有水和阳光，一颗没有。预测结果。'],
        [
          '动物需要什么',
          '食物、水、空气和住所。\n\n| 动物 | 食物 | 家 |\n|---|---|---|\n| 鸟 | 种子 | 鸟巢 |',
        ],
        ['相同与不同', '按身体部分给植物和动物分组：腿、叶子、翅膀、根。'],
        ['我们的观察', '查看豆苗并画出变化：我的植物需要 ___'],
      ],
    },
  },
};

const community: StarterTemplate = {
  id: 'community-helpers',
  subject: 'social_studies',
  grades: ['2'],
  standards: [],
  prStandards: ['2.CC.3', '2.CC.5.1', '2.CC.8.1'],
  activities: progression,
  text: {
    en: {
      name: 'My Community and Its Helpers',
      description: 'Who works in our community, how they help, and where to find them on a map.',
      objective:
        'Students explain how people’s work and public services help the community and make a simple map of it.',
      skills: ['Community workers', 'Public services', 'Making a map'],
      days: [
        ['What is a community?', 'Share places we visit: school, park, market, clinic.'],
        [
          'Community helpers',
          'Match helpers to their work: firefighter, nurse, mail carrier, farmer.',
        ],
        [
          'Services that help us',
          'Which agency helps when…?\n\n| Need | Who helps |\n|---|---|\n| Someone is sick | Health services |',
        ],
        ['Map our community', 'Draw a map with a key: school, park, fire station, store.'],
        ['Thank-you notes', 'Write a note to a community helper: Thank you for ___'],
      ],
    },
    es: {
      name: 'Mi comunidad y quienes nos ayudan',
      description:
        'Quién trabaja en nuestra comunidad, cómo nos ayuda y dónde encontrarlo en un mapa.',
      objective:
        'Los estudiantes explican cómo el trabajo de las personas y los servicios públicos ayudan a la comunidad y hacen un mapa sencillo de ella.',
      skills: ['Trabajadores de la comunidad', 'Servicios públicos', 'Hacer un mapa'],
      days: [
        [
          '¿Qué es una comunidad?',
          'Compartir lugares que visitamos: escuela, parque, mercado, centro de salud.',
        ],
        [
          'Los que nos ayudan',
          'Emparejar trabajadores con su labor: bombero, enfermera, cartero, agricultor.',
        ],
        [
          'Servicios que nos ayudan',
          '¿Qué agencia ayuda cuando…?\n\n| Necesidad | Quién ayuda |\n|---|---|\n| Alguien está enfermo | Servicios de salud |',
        ],
        [
          'El mapa de nuestra comunidad',
          'Dibujar un mapa con leyenda: escuela, parque, estación de bomberos, tienda.',
        ],
        [
          'Notas de agradecimiento',
          'Escribir una nota a un trabajador de la comunidad: Gracias por ___',
        ],
      ],
    },
    fr: {
      name: 'Mon quartier et ceux qui nous aident',
      description:
        'Qui travaille dans notre quartier, comment ces personnes nous aident et où les trouver sur un plan.',
      objective:
        'Les élèves expliquent comment le travail des gens et les services publics aident la collectivité et en dessinent un plan simple.',
      skills: ['Les métiers du quartier', 'Les services publics', 'Dessiner un plan'],
      days: [
        [
          'Qu’est-ce qu’un quartier ?',
          'Partager les lieux que nous fréquentons : école, parc, marché, centre de santé.',
        ],
        [
          'Ceux qui nous aident',
          'Associer les métiers à leur rôle : pompier, infirmière, facteur, agriculteur.',
        ],
        [
          'Les services qui nous aident',
          'Quel service aide quand… ?\n\n| Besoin | Qui aide |\n|---|---|\n| Quelqu’un est malade | Services de santé |',
        ],
        [
          'Le plan de notre quartier',
          'Dessiner un plan avec une légende : école, parc, caserne, magasin.',
        ],
        ['Mots de remerciement', 'Écrire un mot à une personne qui nous aide : Merci de ___'],
      ],
    },
    pt: {
      name: 'Minha comunidade e quem nos ajuda',
      description: 'Quem trabalha em nossa comunidade, como ajuda e onde encontrá-lo no mapa.',
      objective:
        'Os alunos explicam como o trabalho das pessoas e os serviços públicos ajudam a comunidade e fazem um mapa simples dela.',
      skills: ['Trabalhadores da comunidade', 'Serviços públicos', 'Fazer um mapa'],
      days: [
        [
          'O que é uma comunidade?',
          'Compartilhar lugares que visitamos: escola, praça, mercado, posto de saúde.',
        ],
        [
          'Quem nos ajuda',
          'Combinar trabalhadores e seu trabalho: bombeiro, enfermeira, carteiro, agricultor.',
        ],
        [
          'Serviços que nos ajudam',
          'Que órgão ajuda quando…?\n\n| Necessidade | Quem ajuda |\n|---|---|\n| Alguém está doente | Serviços de saúde |',
        ],
        [
          'O mapa da comunidade',
          'Desenhar um mapa com legenda: escola, praça, corpo de bombeiros, loja.',
        ],
        [
          'Bilhetes de agradecimento',
          'Escrever um bilhete a um trabalhador da comunidade: Obrigado por ___',
        ],
      ],
    },
    de: {
      name: 'Meine Gemeinde und ihre Helfer',
      description:
        'Wer in unserer Gemeinde arbeitet, wie diese Menschen helfen und wo wir sie auf der Karte finden.',
      objective:
        'Die Kinder erklären, wie die Arbeit der Menschen und öffentliche Dienste der Gemeinde helfen, und zeichnen eine einfache Karte.',
      skills: ['Berufe in der Gemeinde', 'Öffentliche Dienste', 'Eine Karte zeichnen'],
      days: [
        [
          'Was ist eine Gemeinde?',
          'Orte sammeln, die wir besuchen: Schule, Park, Markt, Arztpraxis.',
        ],
        [
          'Helfer in der Gemeinde',
          'Berufe ihren Aufgaben zuordnen: Feuerwehr, Pflege, Post, Landwirtschaft.',
        ],
        [
          'Dienste, die uns helfen',
          'Wer hilft, wenn …?\n\n| Bedarf | Wer hilft |\n|---|---|\n| Jemand ist krank | Gesundheitsdienst |',
        ],
        [
          'Karte unserer Gemeinde',
          'Eine Karte mit Legende zeichnen: Schule, Park, Feuerwache, Laden.',
        ],
        ['Dankeskarten', 'Einem Helfer aus der Gemeinde schreiben: Danke, dass du ___'],
      ],
    },
    it: {
      name: 'La mia comunità e chi ci aiuta',
      description: 'Chi lavora nella nostra comunità, come ci aiuta e dove trovarlo sulla mappa.',
      objective:
        'Gli alunni spiegano come il lavoro delle persone e i servizi pubblici aiutano la comunità e ne disegnano una mappa semplice.',
      skills: ['I lavori nella comunità', 'I servizi pubblici', 'Disegnare una mappa'],
      days: [
        [
          'Che cos’è una comunità?',
          'Condividere i luoghi che frequentiamo: scuola, parco, mercato, ambulatorio.',
        ],
        [
          'Chi ci aiuta',
          'Abbinare i lavoratori al loro lavoro: vigile del fuoco, infermiera, postino, agricoltore.',
        ],
        [
          'I servizi che ci aiutano',
          'Quale servizio aiuta quando…?\n\n| Bisogno | Chi aiuta |\n|---|---|\n| Qualcuno è malato | Servizi sanitari |',
        ],
        [
          'La mappa della nostra comunità',
          'Disegnare una mappa con legenda: scuola, parco, caserma dei pompieri, negozio.',
        ],
        [
          'Biglietti di ringraziamento',
          'Scrivere un biglietto a chi lavora per la comunità: Grazie per ___',
        ],
      ],
    },
    zh: {
      name: '我的社区和社区帮手',
      description: '谁在我们的社区工作，他们如何帮助大家，以及在地图上哪里能找到他们。',
      objective: '学生说明人们的工作和公共服务如何帮助社区，并画一张简单的社区地图。',
      skills: ['社区里的职业', '公共服务', '画地图'],
      days: [
        ['什么是社区？', '分享我们常去的地方：学校、公园、市场、诊所。'],
        ['社区帮手', '把职业和工作连起来：消防员、护士、邮递员、农民。'],
        [
          '帮助我们的服务',
          '什么时候由哪个部门帮忙？\n\n| 需要 | 谁来帮忙 |\n|---|---|\n| 有人生病 | 卫生服务 |',
        ],
        ['画社区地图', '画一张带图例的地图：学校、公园、消防站、商店。'],
        ['感谢卡', '给一位社区帮手写感谢卡：谢谢你 ___'],
      ],
    },
  },
};

export const earlyStarters: readonly StarterTemplate[] = [
  counting,
  shortVowels,
  adding,
  plantsAndAnimals,
  community,
];
