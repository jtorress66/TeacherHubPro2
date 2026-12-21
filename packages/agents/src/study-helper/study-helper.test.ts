import { describe, expect, it } from 'vitest';
import type { StudyHelperRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { helperSupportGuidance } from '../drafting/supports.ts';
import { reviewHelperReply, StudyHelper, studyHelperSystemPrompt } from './study-helper.ts';

const topic = {
  code: 'CCSS.Math.Content.3.NF.A.3',
  description: 'Explain equivalence of fractions in special cases, and compare fractions.',
};

const request: StudyHelperRequest = {
  subject: 'Math',
  grade: '3',
  language: 'en',
  topic,
  standards: [topic, { code: 'CCSS.Math.Content.3.NF.A.1', description: 'Understand 1/b.' }],
  avoid: ['Explain why 1/2 is bigger than 1/3.'],
  history: [
    { from: 'student', text: 'What is a fraction?' },
    { from: 'helper', text: 'A fraction names equal parts of a whole. What is half of 8?' },
  ],
  message: 'How do I know 1/2 is more than 1/3?',
  supports: [],
};

const help = {
  kind: 'help',
  reply:
    'Picture one pizza cut into 2 equal slices and one cut into 3. Which slices are bigger? What does that tell you?',
};

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown, req = request) => {
  const reviewed = reviewHelperReply(reply(value), req);
  return reviewed.ok ? null : reviewed.error;
};

describe('StudyHelper', () => {
  it('sends the class’s topic, standards, open questions and the chat, and returns the reply', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(help));

    expect(unwrap(await new StudyHelper(llm).reply(request))).toEqual(help);

    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(studyHelperSystemPrompt);
    expect(prompt).toContain('"code":"CCSS.Math.Content.3.NF.A.3"');
    expect(prompt).toContain('Explain why 1/2 is bigger than 1/3.');
    expect(prompt).toContain('What is half of 8?');
    expect(prompt).toContain('Reply in English.');
    expect(prompt.endsWith(`The student's message: ${JSON.stringify(request.message)}`)).toBe(true);
    expect(prompt.startsWith(message?.stablePrefix ?? 'x')).toBe(true);
    expect(message?.stablePrefix).not.toContain(request.message);
  });

  it('explains in the way the student’s support areas call for, only when there are some', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(help)).replyWith(JSON.stringify(help));
    await new StudyHelper(llm).reply(request);
    await new StudyHelper(llm).reply({ ...request, supports: ['math'] });
    const [plain, supported] = llm.requests.map((r) => r.messages[0]);
    expect(plain?.content).not.toContain('How to explain');
    expect(supported?.content).toContain(helperSupportGuidance(['math']));
    expect(supported?.stablePrefix).not.toContain('How to explain');
  });

  it('tells the model it guides children, stays on the class’s topics and flags concerns', () => {
    expect(studyHelperSystemPrompt).toMatch(/never give the final answer/iu);
    expect(studyHelperSystemPrompt).toMatch(/"off_topic"/u);
    expect(studyHelperSystemPrompt).toMatch(/"concern"/u);
    expect(studyHelperSystemPrompt).toMatch(/AI/u);
  });

  it('asks again with the problem when a reply cannot be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ kind: 'chat', reply: 'Hi' }))
      .replyWith(JSON.stringify(help));

    expect(unwrap(await new StudyHelper(llm).reply(request))).toEqual(help);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('"kind"');
  });

  it('keeps no words for a wellbeing concern: the student sees a fixed message instead', () => {
    const reviewed = reviewHelperReply(
      reply({ kind: 'concern', reply: 'I am sorry you feel that way.' }),
      request,
    );
    expect(reviewed).toEqual({ ok: true, value: { kind: 'concern', reply: '' } });
  });

  it('turns down replies it cannot show a student', () => {
    expect(problemOf('Sure! Here is a hint.')).toMatch(/JSON/u);
    expect(problemOf({ kind: 'help', reply: '' })).toMatch(/"reply"/u);
    expect(problemOf({ kind: 'help', reply: 'x'.repeat(1201) })).toMatch(/shorter/u);
    expect(
      problemOf({
        kind: 'help',
        reply:
          'Imagina una pizza cortada en dos partes iguales y otra en tres. ¿Cuál es más grande?',
      }),
    ).toMatch(/English/u);
    expect(reviewHelperReply(reply(help, 'max_tokens'), request)).toMatchObject({ ok: false });
  });

  it('accepts a redirect for an off-topic question', () => {
    expect(
      problemOf({ kind: 'off_topic', reply: 'Let’s get back to fractions. What is 1/4 of 8?' }),
    ).toBeNull();
  });
});
