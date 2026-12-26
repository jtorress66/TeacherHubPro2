import { describe, expect, it } from 'vitest';
import {
  ProjectWriter,
  ReflectionCoach,
  MaterialReviewer,
  BlogPostAgent,
  BlogTopicAgent,
  BlogTranslationAgent,
  BriefWriter,
  ContentWriter,
  ExplanationWriter,
  GameWriter,
  PathWriter,
  PresentationWriter,
  RubricWriter,
  InsightWriter,
  MessageTranslator,
  MisconceptionWriter,
  QuestionExtractor,
  QuizWriter,
  ResourceTopicAgent,
  ResourceWriterAgent,
  ChatbotAgent,
  SubmissionGrader,
  SnippetAgent,
  StandardsSuggester,
  AssignmentAdapter,
  GameAdapter,
  SupportPlanWriter,
  FamilyCardWriter,
  StudyHelper,
  InboxReplyAgent,
  SocialAgent,
  OutreachAgent,
} from '@thp/agents';
import { LocalLlmClient } from '@thp/adapters';
import {
  contentKinds,
  createGameRequest,
  createPathRequest,
  createPresentationRequest,
  createRubricRequest,
  defaultGameModes,
  gameCountRange,
  leniencyFor,
  chatFacts,
  languages,
  type QuestionId,
  chatFacts as snippetFacts,
  type BlogPostId,
  type SnippetCandidate,
} from '@thp/domain';
import { aBusinessSnapshot, aContentRequest, unwrap } from '@thp/testing';
import { localReply } from './local-replies.ts';

const local = () => new LocalLlmClient(localReply);

describe('the local stand-in replies', () => {
  it('writes game content of every kind, with the count asked for, that every mode can play', async () => {
    for (const kind of contentKinds) {
      const count = gameCountRange(kind).max;
      const request = unwrap(
        createGameRequest({
          kind,
          subject: 'science',
          grade: '4',
          topic: 'Space',
          language: 'en',
          count,
        }),
      );
      const content = unwrap(await new GameWriter(local()).write(request));
      expect(content.kind).toBe(kind);
      expect(content.items).toHaveLength(count);
      for (const mode of defaultGameModes.modesFor(kind)) {
        expect(mode.unsuitable(content), `${mode.id} with ${kind}`).toBeNull();
      }
    }
  });

  it('writes a learning path with the lessons asked for; each check asks for the larger number', async () => {
    const request = unwrap(
      createPathRequest({ subject: 'math', grade: '4', language: 'en', level: 3, lessonCount: 4 }),
    );
    const draft = unwrap(await new PathWriter(local()).write(request));
    expect(draft.lessons).toHaveLength(4);
    for (const check of draft.lessons.flatMap((lesson) => lesson.checks)) {
      const larger = String(Math.max(...check.options.map(Number)));
      expect(check.options[check.answer]).toBe(larger);
    }
  });

  it('explains a key word at the start of each lesson only when the path has learning supports', async () => {
    const requestOf = (supports: string[]) =>
      unwrap(
        createPathRequest({
          subject: 'math',
          grade: '4',
          language: 'en',
          level: 3,
          lessonCount: 3,
          supports,
        }),
      );
    const plain = unwrap(await new PathWriter(local()).write(requestOf([])));
    const supported = unwrap(await new PathWriter(local()).write(requestOf(['reading'])));
    expect(plain.lessons[0]?.content).not.toContain('**number line**');
    expect(supported.lessons.every((lesson) => lesson.content.startsWith('**number line**'))).toBe(
      true,
    );
  });

  it('suggests the assignment’s first standard for every question', async () => {
    const suggestions = unwrap(
      await new StandardsSuggester(local()).suggest({
        title: 'Fractions',
        standards: [
          { code: '4.NF.A.1', description: null },
          { code: '4.NF.A.2', description: null },
        ],
        questions: [
          { id: 'q1' as QuestionId, type: 'short_answer', prompt: '1/2 = 2/4?', options: [] },
          { id: 'q2' as QuestionId, type: 'short_answer', prompt: 'Why?', options: [] },
        ],
      }),
    );
    expect(suggestions).toEqual([
      { questionId: 'q1', codes: ['4.NF.A.1'] },
      { questionId: 'q2', codes: ['4.NF.A.1'] },
    ]);
  });

  it('drafts a support plan for the group’s standard that passes in every language', async () => {
    for (const language of languages) {
      const plan = unwrap(
        await new SupportPlanWriter(local()).write({
          standard: { code: '4.NF.A.2', description: null },
          level: 'reteach',
          students: 3,
          range: { low: 40, high: 60 },
          subject: null,
          grade: null,
          language,
          missedQuestions: ['Which is greater: 3/8 or 3/5?'],
          supportAreas: ['math'],
        }),
      );
      expect(plan.goal).toContain('4.NF.A.2');
      expect(plan.materials).toEqual(['worksheet', 'quiz', 'game']);
      expect(plan.supports.map((row) => row.support)).toEqual(['number_line', 'visuals']);
    }
  });

  it('drafts a family card for the standard that passes in every language', async () => {
    for (const language of languages) {
      const card = unwrap(
        await new FamilyCardWriter(local()).write({
          standard: { code: '4.NF.A.2', description: null },
          subject: null,
          grade: null,
          language,
        }),
      );
      expect(card.title).toContain('4.NF.A.2');
      expect(card.steps.length).toBeGreaterThan(1);
    }
  });

  it('drafts a real-world project with one entry per day that passes in every language', async () => {
    for (const language of languages) {
      const project = unwrap(
        await new ProjectWriter(local()).write({
          subject: null,
          grade: null,
          standards: [{ code: '3.NF.A.1', description: null }],
          angle: null,
          days: 4,
          language,
          supports: [],
        }),
      );
      expect(project.title).toContain('Local project');
      expect(project.days).toHaveLength(4);
      expect(project.criteria.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('coaches a reflection and reviews a plan, in every language', async () => {
    for (const language of languages) {
      const coaching = unwrap(
        await new ReflectionCoach(local()).coach({
          answers: { wentWell: '[student] led it', didnt: '', tryNext: '' },
          focus: null,
          lesson: null,
          language,
        }),
      );
      expect(coaching.strategies).toHaveLength(2);
      expect(coaching.strengths[0]).toBe('Local strength: ★ led it');
      const review = unwrap(
        await new MaterialReviewer(local()).review({
          plan: {
            kind: 'conversational_english',
            subject: null,
            topic: 'Topic',
            learningObjectives: null,
            materials: null,
            hook: null,
            learningGoal: null,
            closure: null,
            notes: null,
          },
          subject: null,
          grade: null,
          language,
        }),
      );
      expect(review.items.filter((item) => item.rating === 'improve')).toHaveLength(1);
    }
  });

  it('guides, redirects or flags a concern for the study helper, in every language', async () => {
    const ask = (message: string, language: (typeof languages)[number]) =>
      new StudyHelper(local()).reply({
        subject: null,
        grade: null,
        language,
        topic: { code: '3.NF.A.1', description: null },
        standards: [],
        avoid: [],
        history: [],
        message,
        supports: [],
      });
    for (const language of languages) {
      expect(unwrap(await ask('Why is 1/2 bigger?', language))).toEqual({
        kind: 'help',
        reply: 'Local hint: **model it**, practise it, check it?',
      });
    }
    expect(unwrap(await ask('Who won the football game?', 'en')).kind).toBe('off_topic');
    expect(unwrap(await ask('¿Quién ganó el partido de fútbol?', 'es')).kind).toBe('off_topic');
    expect(unwrap(await ask('Someone hurts me at home', 'en'))).toEqual({
      kind: 'concern',
      reply: '',
    });
    expect(unwrap(await ask('Alguien me lastima', 'es')).kind).toBe('concern');
    const supported = await new StudyHelper(local()).reply({
      subject: null,
      grade: null,
      language: 'en',
      topic: { code: '3.NF.A.1', description: null },
      standards: [],
      avoid: [],
      history: [],
      message: 'Why is 1/2 bigger?',
      supports: ['attention'],
    });
    expect(unwrap(supported).reply).toBe('Local hint, one small step: **model it** first?');
  });

  it('writes a usable worksheet with a table and blanks', async () => {
    const content = unwrap(await new ContentWriter(local()).write(aContentRequest()));
    expect(content).toMatch(/^# /);
    expect(content).toContain('|---|');
    expect(content).toContain('___');
  });

  it('adapts a game’s wording, keeping every item, choice and blank in place', async () => {
    const adapt = (kind: 'questions' | 'sentences', items: { text: string; options: string[] }[]) =>
      new GameAdapter(local()).adapt({
        title: 'Planets',
        areas: ['reading'],
        language: 'en',
        text: { kind, items: items.map((item, index) => ({ index, ...item })) },
      });
    const quiz = unwrap(
      await adapt('questions', [
        { text: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus'] },
        { text: 'x'.repeat(295), options: ['A', 'B'] },
      ]),
    );
    expect(quiz.items[0]).toEqual({
      index: 0,
      text: 'Which planet is closest to the Sun? (read it **twice**)',
      options: ['Mercury', 'Venus'],
    });
    // A line already near the limit is kept as it is.
    expect(quiz.items[1]?.text).toBe('x'.repeat(295));
    const sentences = unwrap(
      await adapt('sentences', [{ text: 'The Sun is a ___.', options: [] }]),
    );
    expect(sentences.items[0]?.text).toBe('The Sun is a ___. (read it **twice**)');
  });

  it('adapts an assignment’s wording, keeping every question and choice in place', async () => {
    const adapted = unwrap(
      await new AssignmentAdapter(local()).adapt({
        title: 'Planets',
        areas: ['reading'],
        language: 'en',
        text: {
          instructions: 'Answer every question.',
          questions: [
            {
              id: 'q1' as QuestionId,
              type: 'multiple_choice',
              prompt: 'Which planet is closest to the Sun?',
              instructions: null,
              options: ['Mercury', 'Venus'],
            },
          ],
        },
      }),
    );
    expect(adapted.questions[0]).toMatchObject({ id: 'q1', options: ['Mercury', 'Venus'] });
    expect(adapted.questions[0]?.prompt).toContain('Which planet is closest to the Sun?');
    expect(adapted.instructions).toContain('[ ]');
  });

  it('adds a key-words section only when the teacher chose learning supports', async () => {
    const plain = unwrap(await new ContentWriter(local()).write(aContentRequest()));
    const supported = unwrap(
      await new ContentWriter(local()).write(aContentRequest({ supports: ['reading'] })),
    );
    expect(plain).not.toContain('## Key words');
    expect(supported).toContain('## Key words');
  });

  it('writes a quiz with the number of questions asked for', async () => {
    const content = unwrap(
      await new ContentWriter(local()).write(aContentRequest({ type: 'quiz', questionCount: 4 })),
    );
    const questions = content.split('## Answer key')[0]?.match(/^\d+\. /gm) ?? [];
    expect(questions).toHaveLength(4);
    // Like a real quiz, answer choices come between the numbered questions.
    expect(content).toContain('2. Question 2 ___?\n\na) Yes\nb) No');
  });

  it('writes a long quiz in parts, numbered 1 to the last with one answer key', async () => {
    const content = unwrap(
      await new ContentWriter(local()).write(aContentRequest({ type: 'quiz', questionCount: 60 })),
    );
    const [questions = '', answers = ''] = content.split('## Answer key');
    expect(questions.match(/^\d+\. /gm)).toHaveLength(60);
    expect(answers.match(/^\d+\. /gm)?.map((line) => Number.parseInt(line, 10))).toEqual(
      Array.from({ length: 60 }, (_, i) => i + 1),
    );
    expect(content.match(/^## Answer key/gm)).toHaveLength(1);
  });

  it('drafts the number of slides asked for, starting with a title slide', async () => {
    const request = unwrap(
      createPresentationRequest({
        topic: 'Volcanoes',
        subject: 'science',
        grade: '5',
        slideCount: 4,
        language: 'en',
      }),
    );
    const draft = unwrap(await new PresentationWriter(local()).draft(request));
    expect(draft.slides).toHaveLength(4);
    expect(draft.slides[0]?.layout).toBe('title');
    // Activity slides are on by default: the last slide is a quick check.
    expect(draft.slides[3]?.activity).toMatchObject({ kind: 'quick_check', answer: 0 });
  });

  it('drafts a rubric with the criteria and levels asked for', async () => {
    const request = unwrap(
      createRubricRequest({ topic: 'Lab report', criteriaCount: 3, levelCount: 5, language: 'en' }),
    );
    const draft = unwrap(await new RubricWriter(local()).draft(request));
    expect(draft.criteria).toHaveLength(3);
    expect(draft.levels.map((level) => level.points)).toEqual([5, 4, 3, 2, 1]);
  });

  it('explains every item sent, in each language, passing the writer’s checks', async () => {
    const items = [
      { index: 0, question: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 'Jupiter' },
      { index: 4, question: 'The Moon is a planet', answer: 'false' },
    ];
    for (const language of languages) {
      const explained = unwrap(
        await new ExplanationWriter(local()).explain({ language, items, supports: [] }),
      );
      expect(explained, language).toHaveLength(2);
    }
  });

  it('flags the quick check students missed, in each language, passing the writer’s checks', async () => {
    const slides = [
      {
        slide: 2,
        title: 'Poll',
        kind: 'poll' as const,
        prompt: 'Like it?',
        options: ['A. Yes', 'B. No'],
        answers: [{ student: 1, answer: 'A. Yes' }],
      },
      {
        slide: 3,
        title: 'Check',
        kind: 'quick_check' as const,
        prompt: 'Which word is a noun?',
        options: ['A. run', 'B. girl'],
        rightAnswer: 'B. girl',
        answers: [
          { student: 1, answer: 'B. girl' },
          { student: 2, answer: 'A. run' },
        ],
      },
    ];
    for (const language of languages) {
      const summary = unwrap(
        await new MisconceptionWriter(local()).summarize({
          language,
          title: 'Nouns',
          studentCount: 2,
          slides,
        }),
      );
      expect(summary.misunderstandings, language).toMatchObject([{ slide: 3, students: [2] }]);
      expect(summary.strengths, language).toHaveLength(1);
    }
    const allRight = [{ ...slides[1], answers: [{ student: 1, answer: 'B. girl' }] }];
    expect(
      unwrap(
        await new MisconceptionWriter(local()).summarize({
          language: 'en',
          title: 'Nouns',
          studentCount: 1,
          slides: allRight as typeof slides,
        }),
      ).misunderstandings,
    ).toEqual([]);
  });

  it("translates the family email into each language, passing the translator's checks", async () => {
    const email = {
      subject: 'Esta semana en Historia 7',
      body: 'Queridas familias:\n\n• Lunes: Causas\n• Martes: Batallas\n\nSaludos,\nAna',
    };
    for (const to of languages.filter((language) => language !== 'es')) {
      const translated = unwrap(
        await new MessageTranslator(local()).translate({ email, from: 'es', to }),
      );
      expect(translated.body.split('\n').filter((line) => line.startsWith('•'))).toHaveLength(2);
    }
  });

  it('writes a morning brief that passes the writer’s checks, inventing no numbers', async () => {
    const brief = unwrap(
      await new BriefWriter(local()).write({
        language: 'es',
        snapshot: aBusinessSnapshot(),
        seo: [],
      }),
    );
    expect(brief.summary).toMatch(/local/i);
    expect(brief.actions.length).toBeGreaterThan(0);
  });

  it('suggests blog topics, drafts a post and translates it, passing the writers’ checks', async () => {
    const facts = chatFacts();
    const topics = unwrap(
      await new BlogTopicAgent(local()).suggest({
        language: 'en',
        existingTitles: ['Local topic 1.1'],
        visitorQuestions: [],
        facts,
      }),
    );
    expect(topics.map((topic) => topic.title)).not.toContain('Local topic 1.1');
    const [topic] = topics;
    if (topic === undefined) throw new Error('no topic');
    const post = unwrap(await new BlogPostAgent(local()).write({ language: 'es', topic, facts }));
    expect(post.title).toBe(topic.title);
    expect(post.body).toContain('(/es/free-tools/rubric-maker)');
    const translated = unwrap(
      await new BlogTranslationAgent(local()).translate({ from: 'es', to: 'fr', text: post }),
    );
    expect(translated.body).toContain('(/fr/free-tools/rubric-maker)');
  });

  it('suggests free resources and writes one, passing the writers’ checks', async () => {
    const facts = chatFacts();
    const topics = unwrap(
      await new ResourceTopicAgent(local()).suggest({
        language: 'en',
        existingTitles: ['Local resource 1.1'],
        visitorQuestions: [],
        facts,
      }),
    );
    expect(topics.map((topic) => topic.title)).not.toContain('Local resource 1.1');
    const [topic] = topics;
    if (topic === undefined) throw new Error('no topic');
    const resource = unwrap(
      await new ResourceWriterAgent(local()).write({ language: 'es', topic, facts }),
    );
    expect(resource.title).toBe(topic.title);
    expect(resource.body).toContain('- ☐ ');
    expect(resource.body).toContain('(/es/free-tools/rubric-maker)');
    const translated = unwrap(
      await new BlogTranslationAgent(local()).translate({ from: 'es', to: 'en', text: resource }),
    );
    expect(translated.body).toContain('(/en/free-tools/rubric-maker)');
  });

  it('drafts a three-bullet insight that passes the writer’s checks', async () => {
    const bullets = unwrap(
      await new InsightWriter(local()).write({
        language: 'en',
        stats: {
          average: 50,
          attendanceRate: 90,
          absences: 1,
          tardies: 0,
          excused: 0,
          sessions: 10,
          missing: 1,
        },
        recentGrades: [],
        recentAttendance: [],
      }),
    );
    expect(bullets).toHaveLength(3);
  });

  it('writes a quiz with the number of questions asked for', async () => {
    const quiz = unwrap(
      await new QuizWriter(local()).write({
        subject: 'math',
        grade: '4',
        topics: ['Fractions'],
        questionCount: 10,
        language: 'en',
      }),
    );
    expect(quiz.questions).toHaveLength(10);
    expect(quiz.questions.at(-1)?.type).toBe('true_false');
  });

  it('answers the website chatbot honestly and with the catalog prices', async () => {
    const ask = (message: string, language: 'en' | 'es' = 'en') =>
      new ChatbotAgent(local()).reply({
        facts: chatFacts(),
        language,
        role: 'teacher',
        interest: 'pricing',
        history: [],
        message,
      });
    expect(unwrap(await ask('How much is it?'))).toContain('$9.99');
    expect(unwrap(await ask('¿Eres un robot?', 'es'))).toContain('asistente de IA');
    expect(unwrap(await ask('What can it do?'))).toContain('Pricing page');
  });

  it('reads a test into a multiple-choice, a true/false and a short-answer question', async () => {
    const test = unwrap(
      await new QuestionExtractor(local()).extract({ text: 'Any test text', language: 'es' }),
    );
    expect(test.questions.map((q) => q.type)).toEqual([
      'multiple_choice',
      'true_false',
      'short_answer',
    ]);
  });

  it('suggests half the points for every open answer it is asked about', async () => {
    const graded = unwrap(
      await new SubmissionGrader(local()).grade({
        language: 'en',
        leniency: leniencyFor('4'),
        questions: [
          {
            id: 'q3' as QuestionId,
            type: 'short_answer',
            prompt: 'Why?',
            points: 5,
            guide: null,
            answer: 'Because',
          },
          {
            id: 'q4' as QuestionId,
            type: 'essay',
            prompt: 'Write',
            points: 10,
            guide: null,
            answer: 'Text',
          },
        ],
      }),
    );
    expect(graded.scores).toEqual({
      q3: { score: 2.5, feedback: 'A good start.' },
      q4: { score: 5, feedback: 'A good start.' },
    });
  });

  it('still drafts lesson plans', () => {
    expect(JSON.parse(localReply({ system: 'planner', messages: [], maxTokens: 1 }))).toMatchObject(
      { standards: [] },
    );
  });
});

describe('the SEO agent’s local reply', () => {
  it('passes the agent’s checks for posts in English, Spanish and Chinese', async () => {
    const candidate = (postId: string, locale: SnippetCandidate['locale'], words: string) =>
      ({
        postId: postId as BlogPostId,
        locale,
        path: `/${locale}/blog/${postId}`,
        title: words.split(' ').slice(0, 3).join(' '),
        description: words.slice(0, 40),
        excerpt: words,
        reasons: ['title_short'],
        search: null,
      }) satisfies SnippetCandidate;
    const candidates = [
      candidate(
        'en-post',
        'en',
        'Pick one goal for the week and plan each day of lessons around it, with the checklist for the class.',
      ),
      candidate(
        'es-post',
        'es',
        'Elija una meta para la semana y planifique cada día de clases con la lista de los pasos para el salón.',
      ),
      candidate(
        'zh-post',
        'zh',
        '为一周选定一个目标，然后围绕这个目标安排每天的课程，并使用可打印的清单检查每一步的进度和结果。',
      ),
    ];
    const drafts = unwrap(
      await new SnippetAgent(local()).write({ candidates, facts: snippetFacts() }),
    );
    expect(drafts.map((d) => d.postId)).toEqual(['en-post', 'es-post', 'zh-post']);
  });

  it('drafts an inbox reply the inbox writer accepts, in English or Spanish', async () => {
    const ask = (subject: string, body: string) =>
      new InboxReplyAgent(local()).draft({
        facts: snippetFacts(),
        sender: 'lead',
        firstName: 'Ana',
        subject,
        body,
      });
    const english = unwrap(await ask('Pricing', 'How much is the school plan for our teachers?'));
    expect(english).toMatchObject({ language: 'en', subject: 'Re: Pricing' });
    expect(english.body).toContain('Ana');
    const spanish = unwrap(
      await ask('Precios', '¿Cuánto cuesta el plan para la escuela y los maestros?'),
    );
    expect(spanish).toMatchObject({ language: 'es', subject: 'Re: Precios' });
  });

  it('drafts an outreach letter the outreach writer accepts, in English or Spanish', async () => {
    const ask = (language: 'en' | 'es') =>
      new OutreachAgent(local()).draft({
        facts: snippetFacts(),
        language,
        firstName: 'Ana',
        organization: 'Colegio San José',
        role: 'principal',
        interest: 'school',
      });
    expect(unwrap(await ask('en')).body).toContain('Hi Ana');
    expect(unwrap(await ask('es')).body).toContain('Hola, Ana');
  });

  it('drafts LinkedIn and YouTube posts the social writer accepts, in English and Spanish', async () => {
    const source = (locale: 'en' | 'es', title: string, description: string) => ({
      postId: 'p1' as BlogPostId,
      locale,
      path: `/${locale}/blog/p1`,
      title,
      description,
      excerpt: description,
    });
    const drafts = unwrap(
      await new SocialAgent(local()).write({
        sources: [
          source(
            'en',
            'Plan a week of lessons around one goal',
            'A practical way to plan a full week of lessons in one sitting, with a checklist you can print.',
          ),
          source(
            'es',
            'Planificar la semana de clases',
            'Una forma práctica de planificar toda una semana de clases de una vez, con una lista para imprimir.',
          ),
        ],
        facts: snippetFacts(),
      }),
    );
    expect(drafts.map((d) => `${d.locale}/${d.channel}`)).toEqual([
      'en/linkedin',
      'en/youtube',
      'es/linkedin',
      'es/youtube',
    ]);
  });
});
