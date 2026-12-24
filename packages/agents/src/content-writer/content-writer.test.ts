import { describe, expect, it } from 'vitest';
import {
  createSchoolStandards,
  maxGenerationLength,
  standardsBook,
  type ContentRequestInput,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import { FakeLlmClient, aContentRequest } from '@thp/testing';
import { ContentWriter } from './content-writer.ts';
import { reviewContent } from './content-review.ts';
import { curriculumBlock } from '../drafting/curriculum.ts';
import { eslGuidance } from '../drafting/esl.ts';

const guide = { title: 'Math 4 pacing', text: 'Unit 3: Fractions and decimals, weeks 9-14.' };
const request = (overrides: Partial<ContentRequestInput> = {}) => aContentRequest(overrides);

const worksheet = [
  '# Equivalent fractions',
  '',
  'Standard: CCSS.Math.Content.4.NF.A.1 and CCSS.Math.Content.4.NF.Z.9',
  '',
  '1. Shade 2/4 of the bar: ___',
].join('\n');

describe('ContentWriter', () => {
  it('asks only for what the content needs, in the teacher’s language, with the official codes', async () => {
    const llm = new FakeLlmClient().replyWith(worksheet);
    await new ContentWriter(llm).write(
      request({ language: 'fr', instructions: 'Use pizza', difficulty: 'easy' }),
    );

    const [sent] = llm.requests;
    const prompt = sent?.messages[0]?.content ?? '';
    expect(sent?.system).toMatch(/Never invent standards codes/);
    expect(prompt).toContain('Write a printable worksheet');
    expect(prompt).toContain('Write in French (français).');
    expect(prompt).toContain('Subject: Mathematics');
    expect(prompt).toContain('Grade: 4');
    expect(prompt).toContain('Topic: Equivalent fractions');
    expect(prompt).toContain('Difficulty: easy');
    expect(prompt).toContain("Teacher's instructions: Use pizza");
    expect(prompt).toContain('CCSS.Math.Content.4.NF.A.1:');
    expect(prompt).not.toContain('CCSS.Math.Content.7.');
  });

  it('offers the chosen list’s codes, and removes invented ones written like them', async () => {
    const llm = new FakeLlmClient().replyWith('# Fracciones\n\nEstándar: 4.N.1.1 y 4.N.99.1');
    const content = await new ContentWriter(llm).write(
      request({ language: 'es', standardsList: 'puerto_rico' }),
    );
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('Puerto Rico Department of Education codes you may cite');
    expect(prompt).toContain('4.N.1.1: ');
    expect(prompt).not.toContain('CCSS.');
    expect(content).toEqual({ ok: true, value: '# Fracciones\n\nEstándar: 4.N.1.1 y ' });
  });

  it('offers a school’s own codes by its list’s name, and removes invented ones like them', async () => {
    const list = createSchoolStandards({
      schoolId: 'school-1' as SchoolId,
      name: 'Religión Riverside',
      rows: [
        {
          line: 2,
          code: 'REL.4.1',
          description: 'Reconoce los sacramentos',
          subject: 'religion',
          grade: '4',
          category: '',
        },
      ],
      allowed: true,
      by: 'u-1' as UserId,
      now: new Date('2026-12-26T12:00:00Z'),
    });
    if (!list.ok) throw new Error('invalid list');
    const llm = new FakeLlmClient().replyWith('# Hoja\n\nEstándar: REL.4.1 y REL.4.99');
    const content = await new ContentWriter(llm).write({
      ...request({ subject: 'religion', language: 'es', standardsList: 'own' }),
      book: standardsBook(list.value),
    });
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('Religión Riverside codes you may cite');
    expect(prompt).toContain('REL.4.1: Reconoce los sacramentos');
    expect(content).toEqual({ ok: true, value: '# Hoja\n\nEstándar: REL.4.1 y ' });
  });

  it('asks for the worksheet’s name and date line in the worksheet’s own language', async () => {
    const llm = new FakeLlmClient().replyWith(worksheet);
    await new ContentWriter(llm).write(request({ language: 'es' }));

    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    // An English "Name: ___" in the instructions was copied as-is into Spanish worksheets.
    expect(prompt).not.toContain('Name: ___');
    expect(prompt).toMatch(/name and the date, labelled in the language you write in/u);
  });

  it('puts what repeats for a subject and grade first, as a cacheable prefix, and the topic after', async () => {
    const llm = new FakeLlmClient().replyWith(worksheet).replyWith(worksheet);
    const writer = new ContentWriter(llm);
    await writer.write(request({ topic: 'Monday: fractions' }));
    await writer.write(request({ topic: 'Tuesday: decimals' }));

    const [monday, tuesday] = llm.requests.map((sent) => sent.messages[0]);
    expect(monday?.stablePrefix).toContain('CCSS.Math.Content.4.NF.A.1:');
    expect(monday?.stablePrefix).toContain('Grade: 4');
    expect(monday?.stablePrefix).not.toContain('Topic:');
    expect(monday?.stablePrefix).toBe(tuesday?.stablePrefix);
    expect(monday?.content.startsWith(monday.stablePrefix ?? '')).toBe(true);
    expect(monday?.content).toContain('Topic: Monday: fractions');
  });

  it("puts the school's curriculum guide in the cacheable prefix when one is given", async () => {
    const llm = new FakeLlmClient().replyWith(worksheet).replyWith(worksheet).replyWith(worksheet);
    const writer = new ContentWriter(llm);
    await writer.write({ ...request({ topic: 'Monday: fractions' }), curriculum: guide });
    await writer.write({ ...request({ topic: 'Tuesday: decimals' }), curriculum: guide });
    await writer.write(request());

    const [monday, tuesday, plain] = llm.requests.map((sent) => sent.messages[0]);
    expect(monday?.stablePrefix).toContain(curriculumBlock(guide));
    expect(monday?.stablePrefix).toBe(tuesday?.stablePrefix);
    expect(monday?.content.startsWith(monday.stablePrefix ?? '')).toBe(true);
    expect(plain?.content).not.toContain('curriculum_guide');
    expect(llm.requests[0]?.system).toBe(llm.requests[2]?.system);
  });

  it('adds the ESL guidance to the request only when the switch is on', async () => {
    const llm = new FakeLlmClient().replyWith(worksheet).replyWith(worksheet);
    const writer = new ContentWriter(llm);
    await writer.write(request());
    await writer.write(request({ esl: true }));

    const [plain, esl] = llm.requests.map((sent) => sent.messages[0]?.content ?? '');
    expect(plain).not.toContain(eslGuidance);
    expect(esl).toContain(eslGuidance);
    expect(llm.requests[0]?.system).toBe(llm.requests[1]?.system);
  });

  it('removes invented codes from the content and keeps official ones', async () => {
    const llm = new FakeLlmClient().replyWith(`\`\`\`markdown\n${worksheet}\n\`\`\``);
    const result = await new ContentWriter(llm).write(request());

    expect(result.ok && result.value).toContain('CCSS.Math.Content.4.NF.A.1');
    expect(result.ok && result.value).not.toContain('NF.Z.9');
    expect(result.ok && result.value.startsWith('# Equivalent fractions')).toBe(true);
  });

  it('asks a quiz for an exact number of numbered questions and an answer key', async () => {
    const llm = new FakeLlmClient().replyWith('# Quiz\n\n## Questions\n\n1. One?\n');
    await new ContentWriter(llm).write(request({ type: 'quiz', questionCount: 8 }));
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('exactly 8 questions');
    expect(prompt).toContain('## Answer key');
  });

  it.each([
    ['lesson_plan', 'Class period: 45 minutes'],
    ['activities', 'Class period: 45 minutes'],
    ['summary', 'summary of the topic'],
  ] as const)('writes a %s prompt', async (type, expected) => {
    const llm = new FakeLlmClient().replyWith(worksheet);
    await new ContentWriter(llm).write(request({ type }));
    expect(llm.requests[0]?.messages[0]?.content).toContain(expected);
  });

  it('tells the model not to cite codes for subjects without Common Core', async () => {
    const llm = new FakeLlmClient().replyWith(worksheet);
    await new ContentWriter(llm).write(request({ subject: 'art' }));
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('Subject: Art');
    expect(prompt).toContain('Do not cite any standards codes.');
  });

  it('retries with the reason when the reply has no heading, then gives up', async () => {
    const llm = new FakeLlmClient().replyWith('Just text').replyWith('Still no heading');
    expect(await new ContentWriter(llm).write(request())).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
    expect(llm.requests[1]?.messages[2]?.content).toContain('Start with a # heading');
  });
});

describe('reviewContent', () => {
  it.each([
    [{ text: 'x', stopReason: 'max_tokens' as const }, /cut off/],
    [{ text: '   ', stopReason: 'end' as const }, /empty/],
    [{ text: 'No heading here', stopReason: 'end' as const }, /# heading/],
    [
      { text: `# T\n\n${'x'.repeat(maxGenerationLength + 1)}`, stopReason: 'end' as const },
      /too long/,
    ],
  ])('rejects %o', (reply, problem) => {
    const result = reviewContent(reply);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(problem);
  });
});
