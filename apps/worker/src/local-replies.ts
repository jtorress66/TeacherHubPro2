import {
  contentSystemPrompt,
  explanationSystemPrompt,
  extractorSystemPrompt,
  gameFormats,
  gameWriterSystemPrompt,
  graderSystemPrompt,
  insightSystemPrompt,
  misconceptionSystemPrompt,
  standardsSystemPrompt,
  adapterSystemPrompt,
  gameAdapterSystemPrompt,
  supportPlanSystemPrompt,
  familyCardSystemPrompt,
  studyHelperSystemPrompt,
  projectSystemPrompt,
  courseLessonSystemPrompt,
  courseOutlineSystemPrompt,
  coachSystemPrompt,
  reviewSystemPrompt,
  briefSystemPrompt,
  blogPostSystemPrompt,
  blogTopicSystemPrompt,
  blogTranslationSystemPrompt,
  pathWriterSystemPrompt,
  resourceTopicSystemPrompt,
  resourceWriterSystemPrompt,
  quizSystemPrompt,
  chatbotSystemPrompt,
  asksIfAi,
  rubricSystemPrompt,
  slidesSystemPrompt,
  translatorSystemPrompt,
  snippetSystemPrompt,
  inboxSystemPrompt,
  socialSystemPrompt,
  outreachSystemPrompt,
} from '@thp/agents';
import { reviewCriteria, type ContentKind, type Language } from '@thp/domain';
import type { LlmRequest } from '@thp/ports';
import { firstCode, localPlannerReply } from './local-planner-reply.ts';

// Scripted replies for the local stand-in model, one per agent (told apart by its system prompt),
// so local runs and E2E tests work without calling Claude.

const promptOf = (request: LlmRequest) => request.messages[0]?.content ?? '';

function contentReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const part = /questions (\d+) to (\d+) and their answer key/.exec(prompt);
  if (part !== null) return quizPartReply(Number(part[1]), Number(part[2]));
  const count = Number(/exactly (\d+) questions/.exec(prompt)?.[1] ?? 0);
  const questions = Array.from(
    { length: count },
    (_, i) => `${String(i + 1)}. Question ${String(i + 1)} ___?\n\na) Yes\nb) No\n`,
  );
  const code = firstCode(prompt);
  // Like the real assistant, material asked for with learning supports explains its key words.
  const keyWords = prompt.includes('Learning supports:')
    ? ['## Key words', '', '- **fraction**: a part of a whole', '']
    : [];
  return [
    '# Local draft',
    '',
    'Name: ___ Date: ___',
    '',
    ...(code === undefined ? [] : [`Standard: ${code}`, '']),
    ...keyWords,
    '## Practice',
    '',
    '| Problem | Answer |',
    '|---|---|',
    '| 1/2 = 2/4 | ___ |',
    '',
    ...(count > 0 ? ['## Questions', '', ...questions, ''] : []),
    '## Answer key',
    '',
    '1. True',
  ].join('\n');
}

/** One part of a long quiz: questions from–to, then their answers with the same numbers. */
function quizPartReply(from: number, to: number): string {
  const numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return [
    '# Local draft',
    '',
    '## Questions',
    '',
    ...numbers.map((n) => `${String(n)}. Question ${String(n)} ___?\n\na) Yes\nb) No\n`),
    '## Answer key',
    '',
    ...numbers.map((n) => `${String(n)}. a) Yes`),
  ].join('\n');
}

function slidesReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const count = Number(/exactly (\d+) slides/.exec(prompt)?.[1] ?? 3);
  // When activity slides are asked for, the last slide is a quick check.
  const interactive = /Make exactly \d+ activity slide/.test(prompt);
  const check = {
    kind: 'quick_check',
    prompt: 'Which point came first?',
    options: ['First point', 'Second point'],
    answer: 0,
  };
  const slides = Array.from({ length: count }, (_, i) =>
    i === 0
      ? { layout: 'title', title: 'Local slides', subtitle: 'A local draft', emoji: '🌋' }
      : {
          layout: 'content',
          title: `Slide ${String(i + 1)}`,
          content: 'A short explanation.',
          bullets: ['First point', 'Second point'],
          emoji: '💡',
          ...(interactive && i === count - 1 ? { activity: check } : {}),
        },
  );
  return JSON.stringify({ title: 'Local slides', slides });
}

/** Three bullets without numbers, so they never mention a percentage the data lacks. */
/** A quiet morning brief with no numbers, so it never contradicts the data it was given. */
function briefReply(): string {
  return JSON.stringify({
    summary:
      'Local brief: written without the AI. Open the pages below to see the latest activity.',
    actions: [
      {
        title: 'Check new leads',
        why: 'Website visitors may be waiting for an answer.',
        target: 'leads',
      },
    ],
  });
}

/** The JSON after a heading line such as "The topic:" in a prompt, or null. */
function jsonAfter(prompt: string, heading: string): Record<string, unknown> | null {
  const start = prompt.indexOf(`${heading}\n`);
  if (start === -1) return null;
  const rest = prompt.slice(start + heading.length + 1);
  const end = rest.indexOf('\n\n');
  try {
    return JSON.parse(end === -1 ? rest : rest.slice(0, end)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Three topics, numbered after the titles the blog already has, so none repeats one. */
function blogTopicsReply(request: LlmRequest): string {
  const prompt = request.messages[0]?.content ?? '';
  const existing = /Titles the blog already has:\n(\[.*\])/u.exec(prompt)?.[1] ?? '[]';
  const count = (JSON.parse(existing) as unknown[]).length;
  const topics = (['lesson-planning', 'grading', 'families'] as const).map((category, index) => ({
    title: `Local topic ${String(count + 1)}.${String(index + 1)}`,
    angle: 'A practical idea for teachers, written without the AI.',
    category,
  }));
  return JSON.stringify({ topics });
}

const localParagraph =
  'This local draft was written without the AI, so the page can be tried for free. '.repeat(12);

/** A whole post on the topic asked for, long enough and linked as the writer's checks want. */
function blogPostReply(request: LlmRequest): string {
  const topic = jsonAfter(request.messages[0]?.content ?? '', 'The topic:');
  const title = typeof topic?.title === 'string' ? topic.title : 'Local draft';
  const body = [
    '## Why it matters',
    localParagraph,
    '## Try it this week',
    `${localParagraph} Try the [free rubric maker](/en/free-tools/rubric-maker).`,
    '## What to check',
    localParagraph,
  ].join('\n\n');
  return JSON.stringify({
    title,
    description: 'A local draft written without the AI, so the blog can be tried for free.',
    body,
  });
}

/** The same post, marked as a translation, with its headings and links kept. */
function blogTranslationReply(request: LlmRequest): string {
  const post = jsonAfter(request.messages[0]?.content ?? '', 'The post:');
  return JSON.stringify({
    title: `${typeof post?.title === 'string' ? post.title : 'Post'} (translated)`,
    description: typeof post?.description === 'string' ? post.description : '',
    body: typeof post?.body === 'string' ? post.body : '',
  });
}

/** Three free resources, numbered after the titles the site already has. */
function resourceTopicsReply(request: LlmRequest): string {
  const prompt = request.messages[0]?.content ?? '';
  const existing = /Titles the blog already has:\n(\[.*\])/u.exec(prompt)?.[1] ?? '[]';
  const count = (JSON.parse(existing) as unknown[]).length;
  const topics = (['families', 'lesson-planning', 'grading'] as const).map((category, index) => ({
    title: `Local resource ${String(count + 1)}.${String(index + 1)}`,
    angle: 'A printable page for teachers, written without the AI.',
    category,
  }));
  return JSON.stringify({ topics });
}

/** A printable resource on the topic asked for: a checklist, lines to fill in and how to use it. */
function resourceReply(request: LlmRequest): string {
  const topic = jsonAfter(request.messages[0]?.content ?? '', 'The resource:');
  const title = typeof topic?.title === 'string' ? topic.title : 'Local resource';
  const steps = Array.from(
    { length: 8 },
    (_, i) => `- ☐ Step ${String(i + 1)}: a thing to check, written without the AI.`,
  );
  const body = [
    'This local resource was written without the AI, so the page can be tried for free. '.repeat(3),
    '## The checklist',
    steps.join('\n'),
    'Name: ____________ Date: ________',
    '## How to use it',
    `${localParagraph} Try the [free rubric maker](/en/free-tools/rubric-maker).`,
  ].join('\n\n');
  return JSON.stringify({
    title,
    description: 'A free printable resource written without the AI, so the site can be tried.',
    body,
  });
}

function insightReply(): string {
  return JSON.stringify({
    bullets: [
      'Local draft: look at the trend in the latest grades.',
      'Check attendance for repeated absences or tardies.',
      'Next step: a short check-in with the student this week.',
    ],
  });
}

/** A short test, whatever the PDF says: enough for an objective score and an open answer. */
function extractorReply(): string {
  return JSON.stringify({
    instructions: 'Answer every question.',
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'Which planet is closest to the Sun?',
        options: ['Mercury', 'Venus', 'Mars'],
        correctOption: 0,
        points: 4,
        instructions: 'A. Choose the best answer.',
      },
      { type: 'true_false', prompt: 'The Sun is a star.', answer: true, points: 2 },
      {
        type: 'short_answer',
        prompt: 'Why do we have day and night?',
        modelAnswer: 'Because the Earth spins.',
        points: 4,
      },
    ],
  });
}

/** As many questions as asked for: multiple choice with the first option right, and one true/false. */
function quizReply(request: LlmRequest): string {
  const count = Number(/Write exactly (\d+) questions/.exec(promptOf(request))?.[1] ?? 5);
  const questions = Array.from({ length: count }, (_, i) =>
    i === count - 1
      ? { type: 'true_false', prompt: 'The week reviewed what we learned.', answer: true }
      : {
          type: 'multiple_choice',
          prompt: `Question ${nth(i)}: which answer is right?`,
          options: ['Right answer', 'Wrong answer', 'Another wrong answer'],
          correctOption: 0,
        },
  );
  return JSON.stringify({ instructions: 'Answer every question.', questions });
}

/**
 * The website chatbot: says it is an AI when asked, and quotes the catalog's prices (read from the
 * facts in the prompt, so they are always the real ones); otherwise a short pointer.
 */
function chatbotReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const spanish = prompt.includes('Reply in Spanish');
  const message = prompt.slice(prompt.lastIndexOf('Visitor: ') + 'Visitor: '.length);
  if (asksIfAi(message)) {
    return spanish
      ? 'Soy Ed, un asistente de IA de TeacherHubPro. ¿En qué le puedo ayudar?'
      : "I'm Ed, an AI assistant for TeacherHubPro. How can I help?";
  }
  if (/price|cost|how much|precio|cuesta|cuánto/iu.test(message)) {
    const facts = JSON.parse(/facts[^\n]*\n(\{.*\})\n/u.exec(prompt)?.[1] ?? '{"plans":[]}') as {
      plans: { id: string; price: number }[];
    };
    const price = (id: string) => String(facts.plans.find((p) => p.id === id)?.price ?? '');
    return spanish
      ? `El plan Individual mensual cuesta $${price('individual_monthly')} al mes y el anual $${price('individual_yearly')} al año.`
      : `The Individual monthly plan is $${price('individual_monthly')} a month, or $${price('individual_yearly')} a year.`;
  }
  return spanish
    ? 'TeacherHubPro ayuda a planificar, calificar y compartir el progreso. Vea la página de precios.'
    : 'TeacherHubPro helps you plan, grade and share progress. See the Pricing page.';
}

/** Half the points for every open question the grader is asked about. */
function graderReply(request: LlmRequest): string {
  const json = /Questions \(JSON\):\n(\[[\s\S]*?\n\])/.exec(promptOf(request))?.[1] ?? '[]';
  const questions = JSON.parse(json) as { id: string; points: number }[];
  return JSON.stringify({
    scores: Object.fromEntries(
      questions.map((q) => [q.id, { score: q.points / 2, feedback: 'A good start.' }]),
    ),
    feedback: 'Keep going.',
  });
}

const spaceWords = [
  'Sun',
  'Moon',
  'Star',
  'Comet',
  'Orbit',
  'Planet',
  'Galaxy',
  'Meteor',
  'Nebula',
  'Rocket',
  'Saturn',
  'Mars',
  'Venus',
  'Earth',
  'Jupiter',
  'Pluto',
  'Crater',
  'Eclipse',
  'Gravity',
  'Neptune',
];

const nth = (i: number): string => String(i + 1);

/** Simple, valid items of each kind, numbered so they are all different. */
const localGameItems: Readonly<Record<ContentKind, (count: number) => unknown[]>> = {
  questions: (count) =>
    Array.from({ length: count }, (_, i) => ({
      prompt: `Question ${nth(i)}: which one is a planet?`,
      options: ['Mars', 'Banana', 'Chair'],
      correct: 'Mars',
    })),
  statements: (count) =>
    Array.from({ length: count }, (_, i) => ({
      statement: `Statement ${nth(i)}: ${i % 2 === 0 ? 'the Sun is a star' : 'the Moon is a star'}`,
      isTrue: i % 2 === 0,
    })),
  sentences: (count) =>
    Array.from({ length: count }, (_, i) => ({
      text: `Fact ${nth(i)}: the ___ is a star.`,
      answer: 'Sun',
    })),
  pairs: (count) =>
    spaceWords.slice(0, count).map((term, i) => ({
      term,
      definition: `Space word number ${nth(i)}`,
    })),
  steps: (count) => Array.from({ length: count }, (_, i) => `Step ${nth(i)} of the process`),
  groups: (count) =>
    Array.from({ length: count }, (_, i) => ({
      name: `Group ${nth(i)}`,
      members: ['a', 'b', 'c'].map((letter) => `Member ${nth(i)}${letter}`),
    })),
};

/** As many items as asked for, of the kind the prompt asks for. */
function gameReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const count = Number(/^Write (\d+) /m.exec(prompt)?.[1] ?? 4);
  const kind =
    (Object.keys(gameFormats) as ContentKind[]).find((k) => prompt.includes(gameFormats[k].ask)) ??
    'pairs';
  const code = firstCode(prompt);
  return JSON.stringify({
    items: localGameItems[kind](count),
    ...(code === undefined ? {} : { standards: [code] }),
  });
}

/** One sentence per language, so the reply passes the language check in every language. */
const localWhy: readonly (readonly [string, (answer: string) => string])[] = [
  ['Spanish', (a) => `Es correcto porque la respuesta es ${a}, como muestra la lección.`],
  ['French', (a) => `C’est juste parce que la réponse est ${a}, comme le montre la leçon.`],
  ['Portuguese', (a) => `Está certo porque a resposta é ${a}, como mostra a lição.`],
  ['German', (a) => `Das ist richtig, weil die Antwort ${a} ist, wie die Stunde zeigt.`],
  ['Italian', (a) => `È giusto perché il risultato che cerchiamo è ${a}, come lo spiega il libro.`],
  ['Chinese', (a) => `这是对的，因为答案是${a}，课上讲过。`],
];

/** One explanation per item sent, in the language asked for. */
function explanationReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const items = JSON.parse(prompt.split('The items:\n')[1] ?? '[]') as { answer?: string }[];
  const language = /Write in ([^\n]+)/.exec(prompt)?.[1] ?? '';
  const why =
    localWhy.find(([name]) => language.includes(name))?.[1] ??
    ((a: string) => `This is right because the answer is ${a}, as the lesson shows.`);
  return JSON.stringify({ explanations: items.map((item) => why(item.answer ?? '')) });
}

/** A local summary's texts per language: the wrong idea, its evidence, how to reteach, a strength. */
const localMisconceptions: readonly (readonly [
  string,
  readonly [string, string, string, string],
])[] = [
  [
    'Spanish',
    [
      'Algunos estudiantes parecen creer que otra respuesta es la correcta.',
      'Varios estudiantes eligieron una respuesta que no es la correcta.',
      'Repasa esta pregunta con un ejemplo nuevo y comenta por qué la respuesta correcta encaja.',
      'La clase participó en todas las actividades.',
    ],
  ],
  [
    'French',
    [
      'Certains élèves semblent croire qu’une autre réponse est la bonne.',
      'Plusieurs élèves ont choisi une réponse qui n’est pas la bonne.',
      'Reprenez cette question avec un nouvel exemple et expliquez pourquoi la bonne réponse convient.',
      'La classe a participé à toutes les activités.',
    ],
  ],
  [
    'Portuguese',
    [
      'Alguns alunos parecem achar que outra resposta é a certa.',
      'Vários alunos escolheram uma resposta que não é a certa.',
      'Revise esta pergunta com um novo exemplo e comente por que a resposta certa se encaixa.',
      'A turma participou de todas as atividades com os colegas.',
    ],
  ],
  [
    'German',
    [
      'Einige Schüler halten anscheinend eine andere Antwort für richtig.',
      'Mehrere Schüler haben eine Antwort gewählt, die nicht die richtige ist.',
      'Gehen Sie die Frage mit einem neuen Beispiel noch einmal durch und besprechen Sie, warum die richtige Antwort passt.',
      'Die Klasse hat bei allen Aktivitäten mitgemacht.',
    ],
  ],
  [
    'Italian',
    [
      'Alcuni studenti sembrano pensare che un’altra risposta sia quella giusta.',
      'Diversi studenti hanno scelto una risposta che non è quella giusta.',
      'Riprenda questa domanda con un nuovo esempio e spieghi perché la risposta giusta è adatta.',
      'La classe ha partecipato a tutte le attività con gli altri studenti.',
    ],
  ],
  [
    'Chinese',
    [
      '一些学生似乎认为另一个答案是正确的。',
      '几名学生选择了不正确的答案。',
      '用一个新的例子再讲一遍这个问题，并说明正确答案为什么合适。',
      '全班参与了所有活动。',
    ],
  ],
];

const englishMisconceptions = [
  'Some students seem to think that another answer is the right one.',
  'Several students chose an answer that is not the right one.',
  'Go over this question again with a new example and talk about why the right answer fits.',
  'The class took part in all of the activities.',
] as const;

interface LocalLessonSlide {
  readonly slide: number;
  readonly kind: string;
  readonly rightAnswer?: string;
  readonly answers: readonly { readonly student: number; readonly answer: unknown }[];
}

/** Flags the first quick check someone got wrong, for those students; nothing when all were right. */
function misconceptionReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const slides = JSON.parse(prompt.slice(prompt.lastIndexOf('\n') + 1)) as LocalLessonSlide[];
  const language = /Write in ([^\n]+)/.exec(prompt)?.[1] ?? '';
  const [idea, evidence, reteach, strength] =
    localMisconceptions.find(([name]) => language.includes(name))?.[1] ?? englishMisconceptions;
  const missed = slides.find(
    (slide) =>
      slide.kind === 'quick_check' && slide.answers.some((a) => a.answer !== slide.rightAnswer),
  );
  const misunderstandings =
    missed === undefined
      ? []
      : [
          {
            slide: missed.slide,
            idea,
            evidence,
            reteach,
            students: missed.answers
              .filter((a) => a.answer !== missed.rightAnswer)
              .map((a) => a.student),
          },
        ];
  return JSON.stringify({ misunderstandings, strengths: [strength] });
}

/** The lessons asked for; every check asks which of two numbers is larger, so tests know the answer. */
function pathReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const count = Number(/Write (\d+) lessons\./.exec(prompt)?.[1] ?? 3);
  // With learning supports, each lesson starts by explaining its key word, as the guidance asks.
  const keyWord = prompt.includes('Learning supports:')
    ? '**number line**: a line that shows numbers in order. '
    : '';
  const lessons = Array.from({ length: count }, (_, l) => ({
    title: `Local lesson ${nth(l)}`,
    objective: `Compare numbers, part ${nth(l)}`,
    minutes: 10,
    content: `${keyWord}In lesson ${nth(l)} we compare numbers: the **larger number** is the one further along the number line.`,
    checks: [0, 1, 2].map((c) => {
      const larger = (l + 1) * 10 + c + 2;
      const smaller = larger - 1;
      return {
        prompt: `Which number is larger: ${String(smaller)} or ${String(larger)}?`,
        options: [String(smaller), String(larger)],
        correct: String(larger),
      };
    }),
  }));
  return JSON.stringify({ title: 'Local learning path', description: 'A local draft.', lessons });
}

function rubricReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const criteriaCount = Number(/exactly (\d+) criteria/.exec(prompt)?.[1] ?? 4);
  const levelCount = Number(/exactly (\d+) levels/.exec(prompt)?.[1] ?? 4);
  const points = Array.from({ length: levelCount }, (_, i) => levelCount - i);
  return JSON.stringify({
    title: 'Local rubric',
    levels: points.map((p) => ({ label: `Level ${String(p)}`, points: p })),
    criteria: Array.from({ length: criteriaCount }, (_, i) => ({
      name: `Local criterion ${String(i + 1)}`,
      descriptors: points.map((p) => `Work at level ${String(p)}`),
    })),
  });
}

/** A stand-in translation's wording in each language, enough for the translator's checks. */
const translationWords: Readonly<
  Record<Language, { name: string; subject: string; greeting: string; intro: string; day: string }>
> = {
  en: {
    name: 'English',
    subject: 'This week in class',
    greeting: 'Dear families,',
    intro: 'This is what the students will learn this week:',
    day: 'Day {n}: the topic of the day',
  },
  es: {
    name: 'Spanish',
    subject: 'Esta semana en la clase',
    greeting: 'Queridas familias:',
    intro: 'Esto es lo que los estudiantes aprenderán esta semana:',
    day: 'Día {n}: el tema del día',
  },
  fr: {
    name: 'French',
    subject: 'Cette semaine en classe',
    greeting: 'Chères familles,',
    intro: 'Voici ce que les élèves vont apprendre cette semaine :',
    day: 'Jour {n} : le sujet du jour',
  },
  pt: {
    name: 'Portuguese',
    subject: 'Esta semana na turma',
    greeting: 'Queridas famílias,',
    intro: 'Isto é o que os alunos vão aprender esta semana com a turma:',
    day: 'Dia {n}: o tema do dia',
  },
  de: {
    name: 'German',
    subject: 'Diese Woche in der Klasse',
    greeting: 'Liebe Familien,',
    intro: 'Das lernen die Schüler und Schülerinnen diese Woche:',
    day: 'Tag {n}: das Thema des Tages',
  },
  it: {
    name: 'Italian',
    subject: 'Questa settimana in classe',
    greeting: 'Care famiglie,',
    intro: 'Ecco che cosa gli studenti impareranno questa settimana con la classe:',
    day: 'Giorno {n}: il tema del giorno',
  },
  zh: {
    name: 'Simplified Chinese',
    subject: '本周课堂内容',
    greeting: '各位家长：',
    intro: '本周学生们将学习以下内容：',
    day: '第{n}天：当天的主题',
  },
};

/** The email in the language asked for: a fixed wording, with one bullet for each of the email's. */
function translationReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const words =
    Object.values(translationWords).find((w) => prompt.includes(`into ${w.name}`)) ??
    translationWords.en;
  const bullets = (prompt.match(/•/g) ?? []).length;
  const days = Array.from({ length: bullets }, (_, i) => `• ${words.day.replace('{n}', nth(i))}`);
  const body = [words.greeting, words.intro, days.join('\n')].join('\n\n');
  return JSON.stringify({ subject: words.subject, body });
}

/** Text cut at a word boundary to at most `max` characters. */
const clip = (text: string, max: number): string => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.:;…-]+$/u, '');
};

/** A new search title and description for each post, made from the post's own words. */
function snippetReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const heading = 'The posts:\n';
  const listed = prompt.slice(prompt.indexOf(heading) + heading.length);
  const posts = JSON.parse(listed) as {
    id: string;
    title: string;
    description: string;
    start: string;
    language: string;
  }[];
  const fixes = posts.map((post) => {
    const chinese = post.language.startsWith('Simplified Chinese');
    return {
      id: post.id,
      title: clip(`${post.title}: ${post.start}`, chinese ? 28 : 58),
      description: clip(`${post.description} ${post.start}`, chinese ? 78 : 155),
      why: post.start.split(' ').slice(0, 8).join(' '),
    };
  });
  return JSON.stringify({ fixes });
}

/**
 * A short reply to an inbox email, in Spanish when the email looks Spanish and English otherwise,
 * greeting the sender by the first name the prompt gives.
 */
function inboxReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const firstName = /^First name: (.*)$/mu.exec(prompt)?.[1]?.trim() ?? '';
  const subject = /^Subject: (.*)$/mu.exec(prompt)?.[1]?.trim() ?? '';
  const email = prompt.slice(prompt.indexOf('Their email:'));
  const spanish = /[¿¡ñáéíóú]|\b(el|la|los|las|para|que|cuánto)\b/iu.test(email);
  const name = firstName === '(unknown)' ? '' : firstName;
  return JSON.stringify(
    spanish
      ? {
          language: 'es',
          subject: `Re: ${subject}`,
          body: `Hola, ${name}:\n\nGracias por escribirnos. Puede ver los planes y precios en la página de precios, y la prueba gratis no necesita tarjeta.\n\n¿Le gustaría ver la demo de 5 minutos?`,
        }
      : {
          language: 'en',
          subject: `Re: ${subject}`,
          body: `Hi ${name},\n\nThanks for writing. You can see the plans and prices on the Pricing page, and the free trial needs no card.\n\nWould you like to see the 5-minute demo?`,
        },
  );
}

/** A LinkedIn and a YouTube post for each blog post, made from the post's own words. */
function socialReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const heading = 'The blog posts:\n';
  const posts = JSON.parse(prompt.slice(prompt.indexOf(heading) + heading.length)) as {
    id: string;
    title: string;
    description: string;
    language: string;
  }[];
  return JSON.stringify({
    posts: posts.flatMap((post) => {
      const spanish = post.language.startsWith('Spanish');
      const intro = spanish ? 'Nuevo en el blog:' : 'New on the blog:';
      const text = `${intro} ${post.title}. ${post.description}`.replace(/\d/gu, '');
      return [
        { id: post.id, channel: 'linkedin', text: clip(`${text} ${text} #teachers`, 1200) },
        { id: post.id, channel: 'youtube', text: clip(text, 480) },
      ];
    }),
  });
}

/** A short outreach letter, in Spanish when asked for Spanish and English otherwise. */
function outreachReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const firstName = /^First name: (.*)$/mu.exec(prompt)?.[1]?.trim() ?? '';
  const name = firstName === '(unknown)' ? '' : firstName;
  const spanish = prompt.includes('Write in Spanish');
  return JSON.stringify(
    spanish
      ? {
          subject: 'TeacherHubPro para su escuela',
          body: `Hola, ${name}:\n\nGracias por escribirnos sobre TeacherHubPro. Puede ver los planes para escuelas en la página de precios, y la prueba gratis no necesita tarjeta.\n\n¿Le gustaría una llamada corta esta semana?`,
        }
      : {
          subject: 'TeacherHubPro for your school',
          body: `Hi ${name},\n\nThanks for reaching out about TeacherHubPro. You can see the school plans on the Pricing page, and the free trial needs no card.\n\nWould a short call this week help?`,
        },
  );
}

/** The stand-in's tip on each game line: short, so the line stays within the limit. */
const gameTip = ' (read it **twice**)';

/**
 * An adapted game (a stand-in for local runs): each line with a short reading tip (unless it would
 * grow too long), every choice and blank kept in place.
 */
function gameAdapterReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const label = 'Its wording (JSON): ';
  const items = JSON.parse(prompt.slice(prompt.indexOf(label) + label.length)) as readonly {
    readonly index: number;
    readonly text: string;
    readonly options: readonly string[];
  }[];
  return JSON.stringify({
    items: items.map((item) => ({
      ...item,
      text: item.text.length + gameTip.length > 300 ? item.text : `${item.text}${gameTip}`,
    })),
  });
}

/**
 * An adapted version (a stand-in for local runs): numbered steps with checkboxes, each prompt with
 * a short reading tip, every choice kept in place.
 */
function adapterReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const json = prompt.slice(prompt.indexOf('Its wording (JSON): ') + 'Its wording (JSON): '.length);
  const text = JSON.parse(json) as {
    readonly questions: readonly {
      readonly id: string;
      readonly prompt: string;
      readonly options: readonly string[];
    }[];
  };
  return JSON.stringify({
    instructions:
      '1. [ ] Read each question slowly.\n2. [ ] Answer it.\n3. [ ] Check your answers.',
    questions: text.questions.map((question) => ({
      id: question.id,
      prompt: `${question.prompt}\n\n**Tip:** read it twice.`,
      instructions: null,
      options: question.options,
    })),
  });
}

/** Suggests the assignment's first standard for every question (a stand-in for local runs). */
function standardsReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const line = (label: string) =>
    prompt
      .split('\n')
      .find((text) => text.startsWith(label))
      ?.slice(label.length) ?? '[]';
  const standards = JSON.parse(line('Standards: ')) as readonly { readonly code: string }[];
  const questions = JSON.parse(line('Questions: ')) as readonly { readonly id: string }[];
  const first = standards[0]?.code;
  return JSON.stringify({
    questions: questions.map((question) => ({
      id: question.id,
      codes: first === undefined ? [] : [first],
    })),
  });
}

/**
 * A short plan for the group's standard (a stand-in for local runs). Its words are in none of the
 * language checker's lists, so it passes for a teacher in any language.
 */
function supportPlanReply(request: LlmRequest): string {
  const label = 'The group: ';
  const line =
    promptOf(request)
      .split('\n')
      .find((text) => text.startsWith(label))
      ?.slice(label.length) ?? '{}';
  const group = JSON.parse(line) as {
    readonly standard?: { readonly code?: string };
    readonly level?: string;
  };
  const code = group.standard?.code ?? '';
  return JSON.stringify({
    standard: code,
    goal: `Local draft: ${code}`,
    strategy: 'Local draft: model it, practise it, check it.',
    activities: [
      { text: 'Warm-up: 5 quick questions', minutes: 10 },
      { text: 'Practice in pairs', minutes: 15 },
    ],
    materials: ['worksheet', 'quiz', 'game'],
    check: 'Quick quiz: 5 questions',
    reviewInDays: 10,
    supports:
      group.level === 'demonstrated'
        ? []
        : [
            { support: 'number_line', reason: 'Local draft: 1/2 = 2/4' },
            { support: 'visuals', reason: 'Local draft: model it' },
          ],
  });
}

/**
 * A family card for the standard (a stand-in for local runs). Its words are in none of the
 * language checker's lists, so it passes for a teacher in any language.
 */
function familyCardReply(request: LlmRequest): string {
  const label = 'The standard: ';
  const line =
    promptOf(request)
      .split('\n')
      .find((text) => text.startsWith(label))
      ?.slice(label.length) ?? '{}';
  const found = JSON.parse(line) as { readonly standard?: { readonly code?: string } };
  const code = found.standard?.code ?? '';
  return JSON.stringify({
    standard: code,
    title: `Local card: ${code}`.slice(0, 80),
    meaning: 'Local draft: model it, practise it, check it.',
    steps: ['Warm-up: 5 quick questions', 'Practice: 3 more'],
    minutes: 10,
  });
}

/**
 * A real-world project (a stand-in for local runs): one step a day for the days asked, two parts
 * to hand in and a two-row rubric. Its words pass for a teacher in any language.
 */
/** The outline asked for, each lesson with the first code of the list it was given. */
function courseOutlineReply(request: LlmRequest): string {
  const prompt = promptOf(request);
  const size = /exactly (\d+) units of exactly (\d+) lessons/.exec(prompt);
  const code = /codes for this subject and grade:\n(\S+):/.exec(prompt)?.[1];
  const units = Array.from({ length: Number(size?.[1] ?? 1) }, (_, u) => ({
    title: `Local unit ${nth(u)}`,
    lessons: Array.from({ length: Number(size?.[2] ?? 1) }, (_l, l) => ({
      title: `Local lesson ${nth(u)} ${nth(l)}`,
      goal: 'You will say what the parts of a fraction mean',
      minutes: 30,
      standards: code === undefined ? [] : [code],
    })),
  }));
  return JSON.stringify({ description: 'A local course.', units });
}

/** A short lesson with one diagram, one scene to illustrate and three questions. */
function courseLessonReply(): string {
  return JSON.stringify({
    parts: [
      { text: 'A **fraction** names equal parts of a whole.' },
      {
        diagram: { kind: 'fraction', shape: 'circle', fractions: [{ shaded: 3, parts: 4 }] },
        alt: 'A circle in 4 equal parts, 3 of them shaded',
        caption: 'Three fourths',
      },
      { text: 'The bottom number counts all the parts. The top number counts the shaded ones.' },
      {
        illustration: 'Two friends sharing a round pizza cut in equal slices',
        alt: 'Two friends share a pizza',
        caption: null,
      },
    ],
    questions: [
      { prompt: 'How much of the circle is shaded?', options: ['3/4', '1/4'], correct: '3/4' },
      {
        prompt: 'What does the bottom number count?',
        options: ['All parts', 'The shaded parts'],
        correct: 'All parts',
      },
      { prompt: 'Are the parts equal?', options: ['Yes', 'No'], correct: 'Yes' },
    ],
  });
}

function projectReply(request: LlmRequest): string {
  const label = 'The project: ';
  const line =
    promptOf(request)
      .split('\n')
      .find((text) => text.startsWith(label))
      ?.slice(label.length) ?? '{}';
  const found = JSON.parse(line) as {
    readonly standards?: readonly { readonly code: string }[];
    readonly days?: number;
  };
  const levels = ['Local level 4', 'Local level 3', 'Local level 2', 'Local level 1'];
  return JSON.stringify({
    standards: (found.standards ?? []).map((standard) => standard.code),
    title: 'Local project: model it, practise it, check it',
    scenario: 'Local scenario: model it, practise it, check it.',
    days: Array.from({ length: found.days ?? 3 }, (_, day) => ({
      steps: [`Local step ${String(day + 1)}: model it, practise it, check it`],
    })),
    materials: ['Local material'],
    deliverables: ['Local part 1: model it', 'Local part 2: check it'],
    criteria: [
      { name: 'Local criterion 1', levels },
      { name: 'Local criterion 2', levels },
    ],
  });
}

/**
 * Coaching on a lesson reflection (a stand-in for local runs). Its first strength repeats the
 * start of "what went well" as the coach received it, each [student] shown as ★, so tests can see
 * that no name reached it. Its other words pass in any language.
 */
function coachReply(request: LlmRequest): string {
  const label = 'The reflection: ';
  const line =
    promptOf(request)
      .split('\n')
      .find((text) => text.startsWith(label))
      ?.slice(label.length) ?? '{}';
  const wentWell = (JSON.parse(line) as { readonly wentWell?: string }).wentWell ?? '';
  const heard = wentWell.replaceAll('[student]', '★').slice(0, 120);
  return JSON.stringify({
    strengths: [`Local strength: ${heard}`],
    strategies: [
      { name: 'Local strategy 1', how: 'Local how: model it, practise it, check it.' },
      { name: 'Local strategy 2', how: 'Local how: model it, practise it, check it.' },
    ],
    nextStep: 'Local next step: model it, practise it, check it',
  });
}

/** A lesson plan review (a stand-in for local runs): every criterion, one to improve. */
function reviewReply(): string {
  return JSON.stringify({
    summary: 'Local summary: model it, practise it, check it.',
    items: reviewCriteria.map((criterion) => ({
      criterion,
      rating: criterion === 'checks' ? 'improve' : 'strong',
      note: 'Local note: model it, practise it, check it.',
      suggestion: criterion === 'checks' ? 'Local suggestion: check it.' : null,
    })),
  });
}

/**
 * The study helper's reply (a stand-in for local runs): a concern or an off-topic redirect for a
 * few telltale words, otherwise a hint. Its words pass for a student in any language.
 */
function studyHelperReply(request: LlmRequest): string {
  const label = "The student's message: ";
  const prompt = promptOf(request);
  const message = (
    JSON.parse(prompt.slice(prompt.lastIndexOf(label) + label.length)) as string
  ).toLowerCase();
  if (/hurt|lastim/u.test(message)) return JSON.stringify({ kind: 'concern', reply: '' });
  if (/football|fútbol/u.test(message)) {
    return JSON.stringify({
      kind: 'off_topic',
      reply: 'Local redirect: model it, practise it, check it?',
    });
  }
  // With learning supports, one small step at a time, as the guidance asks.
  const reply = prompt.includes('How to explain')
    ? 'Local hint, one small step: **model it** first?'
    : 'Local hint: **model it**, practise it, check it?';
  return JSON.stringify({ kind: 'help', reply });
}

const repliesBySystem: ReadonlyMap<string, (request: LlmRequest) => string> = new Map([
  [contentSystemPrompt, contentReply],
  [slidesSystemPrompt, slidesReply],
  [rubricSystemPrompt, rubricReply],
  [extractorSystemPrompt, extractorReply],
  [graderSystemPrompt, graderReply],
  [insightSystemPrompt, insightReply],
  [briefSystemPrompt, briefReply],
  [blogTopicSystemPrompt, blogTopicsReply],
  [blogPostSystemPrompt, blogPostReply],
  [blogTranslationSystemPrompt, blogTranslationReply],
  [resourceTopicSystemPrompt, resourceTopicsReply],
  [resourceWriterSystemPrompt, resourceReply],
  [quizSystemPrompt, quizReply],
  [chatbotSystemPrompt, chatbotReply],
  [gameWriterSystemPrompt, gameReply],
  [explanationSystemPrompt, explanationReply],
  [misconceptionSystemPrompt, misconceptionReply],
  [standardsSystemPrompt, standardsReply],
  [adapterSystemPrompt, adapterReply],
  [gameAdapterSystemPrompt, gameAdapterReply],
  [supportPlanSystemPrompt, supportPlanReply],
  [familyCardSystemPrompt, familyCardReply],
  [studyHelperSystemPrompt, studyHelperReply],
  [projectSystemPrompt, projectReply],
  [courseOutlineSystemPrompt, courseOutlineReply],
  [courseLessonSystemPrompt, courseLessonReply],
  [coachSystemPrompt, coachReply],
  [reviewSystemPrompt, reviewReply],
  [pathWriterSystemPrompt, pathReply],
  [translatorSystemPrompt, translationReply],
  [snippetSystemPrompt, snippetReply],
  [inboxSystemPrompt, inboxReply],
  [socialSystemPrompt, socialReply],
  [outreachSystemPrompt, outreachReply],
]);

export function localReply(request: LlmRequest): string {
  return (repliesBySystem.get(request.system) ?? localPlannerReply)(request);
}
