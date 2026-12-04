import { describe, expect, it } from 'vitest';
import { chatFacts, type BlogTopic } from '@thp/domain';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { BlogTranslationAgent } from './blog-writers.ts';
import {
  ResourceTopicAgent,
  ResourceWriterAgent,
  resourceTopicSystemPrompt,
  resourceWriterSystemPrompt,
} from './resource-writers.ts';

const facts = chatFacts();
const topic: BlogTopic = {
  title: 'Parent-teacher conference checklist',
  angle: 'A printable checklist to prepare, run and follow up a conference.',
  category: 'families',
};
const checklist = Array.from(
  { length: 12 },
  (_, i) => `- ☐ Step ${String(i + 1)}: ${'check one thing before the meeting. '.repeat(2)}`,
).join('\n');
const body = [
  'A short introduction that says who this checklist is for and when to use it. '.repeat(3),
  '## The checklist',
  checklist,
  '## Notes',
  'Family name: ____________ Date: ________',
  '## How to use it',
  `${'Print it, keep it with your grade book and tick each step as you go. '.repeat(3)} Plan the follow-up in [TeacherHubPro](/en/features).`,
].join('\n\n');
const resource = {
  title: 'Parent-teacher conference checklist',
  description:
    'A free printable checklist to prepare, run and follow up a parent-teacher conference, step by step.',
  body,
};

describe('ResourceTopicAgent', () => {
  const topics = [
    topic,
    { ...topic, title: 'Weekly lesson plan template', category: 'lesson-planning' },
    { ...topic, title: 'Classroom rules poster', category: 'schools' },
  ];

  it('asks for printable resources teachers search for, in the language, without repeats', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify({ topics }));
    const result = await new ResourceTopicAgent(llm).suggest({
      language: 'es',
      existingTitles: ['Grading rubric template'],
      visitorQuestions: [],
      facts,
    });
    expect(unwrap(result)).toEqual(topics);
    const [sent] = llm.requests;
    expect(sent?.system).toBe(resourceTopicSystemPrompt);
    expect(sent?.system).toMatch(/printable/i);
    const prompt = sent?.messages[0]?.content ?? '';
    expect(prompt).toContain('Spanish (español)');
    expect(prompt).toContain('Grading rubric template');
    expect(prompt.startsWith(sent?.messages[0]?.stablePrefix ?? '-')).toBe(true);
  });

  it('turns down a title the site already has', async () => {
    const repeat = [...topics.slice(0, 2), { ...topic, title: 'GRADING RUBRIC TEMPLATE' }];
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ topics: repeat }))
      .replyWith(JSON.stringify({ topics: repeat }));
    const result = await new ResourceTopicAgent(llm).suggest({
      language: 'en',
      existingTitles: ['Grading rubric template'],
      visitorQuestions: [],
      facts,
    });
    expect(result.ok).toBe(false);
  });
});

describe('ResourceWriterAgent', () => {
  it('writes the resource with a part to print, how to use it and a link to the app, in the language', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(resource));
    const draft = unwrap(
      await new ResourceWriterAgent(llm).write({ language: 'es', topic, facts }),
    );
    expect(draft.title).toBe(resource.title);
    expect(draft.body).toContain('(/es/features)');
    const [sent] = llm.requests;
    expect(sent?.system).toBe(resourceWriterSystemPrompt);
    expect(sent?.system).toMatch(/never invent/i);
    expect(sent?.system).toMatch(/minors/i);
  });

  it('asks again for a resource with nothing to fill in, no link to the app, an outside link or an invented price', async () => {
    // As long as the real one, but with nothing to tick or fill in.
    const noPrintable = body.replaceAll('- ☐ ', '- ').replace(/_+/gu, 'a line');
    const bad = [
      { ...resource, body: body.replaceAll('## ', '') },
      { ...resource, body: noPrintable },
      { ...resource, body: body.replace('[TeacherHubPro](/en/features)', 'TeacherHubPro') },
      { ...resource, body: `${body}\n\nMore at [this site](https://example.org).` },
      { ...resource, body: `${body}\n\nTeacherHubPro costs $2 a month.` },
      { ...resource, body: '## Short\n\n- ☐ One step. [App](/en)' },
    ];
    for (const reply of bad) {
      const llm = new FakeLlmClient()
        .replyWith(JSON.stringify(reply))
        .replyWith(JSON.stringify(reply));
      const result = await new ResourceWriterAgent(llm).write({ language: 'en', topic, facts });
      expect(result).toEqual({ ok: false, error: { code: 'invalid_output' } });
    }
  });
});

describe('translating a free resource', () => {
  it('accepts a translation as long as the resource itself, shorter than an article', async () => {
    const spanish = {
      title: 'Lista de verificación para la reunión de padres y maestros',
      description:
        'Una lista gratuita para imprimir que le ayuda a preparar, llevar y dar seguimiento a la reunión.',
      body: body.replace('## The checklist', '## La lista'),
    };
    const llm = new FakeLlmClient().replyWith(JSON.stringify(spanish));
    const result = await new BlogTranslationAgent(llm).translate({
      from: 'en',
      to: 'es',
      text: resource,
    });
    expect(unwrap(result).body).toContain('(/es/features)');
  });
});
