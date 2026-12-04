import { describe, expect, it } from 'vitest';
import { chatFacts, type BlogTopic } from '@thp/domain';
import { FakeLlmClient, unwrap } from '@thp/testing';
import {
  BlogPostAgent,
  BlogTopicAgent,
  BlogTranslationAgent,
  blogPostSystemPrompt,
  blogTopicSystemPrompt,
  blogTranslationSystemPrompt,
  localizeLinks,
} from './blog-writers.ts';

const facts = chatFacts();
const topic: BlogTopic = {
  title: 'How to plan a week of lessons in one sitting',
  angle: 'A step-by-step routine for busy teachers.',
  category: 'lesson-planning',
};
const paragraph = 'A practical paragraph that helps teachers plan with less stress. '.repeat(14);
const body = [
  '## Start with the standards',
  paragraph,
  '## Plan each day',
  `${paragraph} Try the [free rubric maker](/en/free-tools/rubric-maker).`,
  '## Check the week',
  paragraph,
].join('\n\n');
const post = {
  title: 'How to plan a week of lessons in one sitting',
  description:
    'A simple routine to plan a whole week of lessons in one sitting, aligned with the standards.',
  body,
};

describe('localizeLinks', () => {
  it('moves site links to the post’s language', () => {
    expect(localizeLinks('See [it](/en/pricing).', 'es')).toEqual({
      ok: true,
      value: 'See [it](/es/pricing).',
    });
  });

  it('refuses links to other sites or made-up pages', () => {
    expect(localizeLinks('See [x](https://example.org).', 'en').ok).toBe(false);
    expect(localizeLinks('See [x](/en/secret).', 'en').ok).toBe(false);
  });
});

describe('BlogTopicAgent', () => {
  const topics = [
    topic,
    { ...topic, title: 'Grading essays faster', category: 'grading' },
    { ...topic, title: 'Talking to families', category: 'families' },
  ];

  it('sends the facts, existing titles and visitor questions, asking for the language', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify({ topics }));
    const result = await new BlogTopicAgent(llm).suggest({
      language: 'es',
      existingTitles: ['Lesson plans in Spanish'],
      visitorQuestions: ['Does it grade essays?'],
      facts,
    });
    expect(unwrap(result)).toEqual(topics);
    const [sent] = llm.requests;
    expect(sent?.system).toBe(blogTopicSystemPrompt);
    const prompt = sent?.messages[0]?.content ?? '';
    expect(prompt).toContain('Spanish (español)');
    expect(prompt).toContain('Lesson plans in Spanish');
    expect(prompt).toContain('Does it grade essays?');
    expect(prompt.startsWith(sent?.messages[0]?.stablePrefix ?? '-')).toBe(true);
  });

  it('asks again for a reply that is not JSON, has too few topics, or a topic without an angle', async () => {
    const bad = [
      'Some topics: planning, grading.',
      JSON.stringify({ topics: topics.slice(0, 1) }),
      JSON.stringify({
        topics: [...topics.slice(0, 2), { title: 'No angle', category: 'grading' }],
      }),
    ];
    for (const reply of bad) {
      const llm = new FakeLlmClient().replyWith(reply).replyWith(reply);
      const result = await new BlogTopicAgent(llm).suggest({
        language: 'en',
        existingTitles: [],
        visitorQuestions: [],
        facts,
      });
      expect(result.ok).toBe(false);
    }
  });

  it('turns down a title the blog already has, or an unknown category', async () => {
    const repeat = [...topics.slice(0, 2), { ...topic, title: 'LESSON PLANS IN SPANISH' }];
    const unknown = [...topics.slice(0, 2), { ...topic, category: 'sports' }];
    for (const bad of [repeat, unknown]) {
      const llm = new FakeLlmClient()
        .replyWith(JSON.stringify({ topics: bad }))
        .replyWith(JSON.stringify({ topics: bad }));
      const result = await new BlogTopicAgent(llm).suggest({
        language: 'en',
        existingTitles: ['Lesson plans in Spanish'],
        visitorQuestions: [],
        facts,
      });
      expect(result.ok).toBe(false);
    }
  });
});

describe('BlogPostAgent', () => {
  it('drafts a post in the language, with its links moved to that language', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(post));
    const draft = unwrap(await new BlogPostAgent(llm).write({ language: 'es', topic, facts }));
    expect(draft.title).toBe(post.title);
    expect(draft.body).toContain('(/es/free-tools/rubric-maker)');
    const [sent] = llm.requests;
    expect(sent?.system).toBe(blogPostSystemPrompt);
    expect(sent?.system).toMatch(/never invent/i);
    expect(sent?.messages[0]?.content).toContain('"price"');
  });

  it('asks again for a reply cut off, not JSON, missing a part, or with a title too long', async () => {
    const bad: [string, 'end' | 'max_tokens'][] = [
      [JSON.stringify(post), 'max_tokens'],
      ['Here is your post!', 'end'],
      [JSON.stringify({ title: post.title, body }), 'end'],
      [JSON.stringify({ ...post, title: 'A very long title. '.repeat(10) }), 'end'],
    ];
    for (const [reply, stopReason] of bad) {
      const llm = new FakeLlmClient().replyWith(reply, stopReason).replyWith(reply, stopReason);
      const result = await new BlogPostAgent(llm).write({ language: 'en', topic, facts });
      expect(result).toEqual({ ok: false, error: { code: 'invalid_output' } });
    }
  });

  it('asks again for a post with an invented price, an outside link, or too little to read', async () => {
    const bad = [
      { ...post, body: `${body}\n\nIt costs only $4.99 a month.` },
      { ...post, body: `${body}\n\nRead [this](https://example.org/tips).` },
      { ...post, body: '## Short\n\nToo short.' },
      { ...post, description: 'Short.' },
    ];
    for (const reply of bad) {
      const llm = new FakeLlmClient()
        .replyWith(JSON.stringify(reply))
        .replyWith(JSON.stringify(reply));
      const result = await new BlogPostAgent(llm).write({ language: 'en', topic, facts });
      expect(result).toEqual({ ok: false, error: { code: 'invalid_output' } });
    }
  });
});

describe('BlogTranslationAgent', () => {
  const spanish = {
    title: 'Cómo planificar una semana de clases de una sola vez',
    description:
      'Una rutina sencilla para planificar toda una semana de clases de una vez, alineada con los estándares.',
    body: body.replace('Start with the standards', 'Empiece por los estándares'),
  };

  it('translates keeping the headings and links, moved to the new language', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(spanish));
    const result = unwrap(
      await new BlogTranslationAgent(llm).translate({ from: 'en', to: 'es', text: post }),
    );
    expect(result.title).toBe(spanish.title);
    expect(result.body).toContain('(/es/free-tools/rubric-maker)');
    expect(llm.requests[0]?.system).toBe(blogTranslationSystemPrompt);
  });

  it('asks again when a heading or a link went missing, or the reply is not JSON', async () => {
    const lostHeading = {
      ...spanish,
      body: spanish.body.replace('## Plan each day', 'Plan each day'),
    };
    const lostLink = {
      ...spanish,
      body: spanish.body.replace(
        '[free rubric maker](/en/free-tools/rubric-maker)',
        'free rubric maker',
      ),
    };
    for (const reply of [JSON.stringify(lostHeading), JSON.stringify(lostLink), 'Traducción:']) {
      const llm = new FakeLlmClient().replyWith(reply).replyWith(reply);
      const result = await new BlogTranslationAgent(llm).translate({
        from: 'en',
        to: 'es',
        text: post,
      });
      expect(result.ok).toBe(false);
    }
  });
});
