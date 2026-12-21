import { describe, expect, it } from 'vitest';
import {
  createContentRequest,
  createDraftRequest,
  createPresentationRequest,
  createRubricRequest,
  materialSupportAreas,
} from '@thp/domain';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { ContentWriter } from '../content-writer/content-writer.ts';
import { LessonPlanner } from '../lesson-planner/lesson-planner.ts';
import { PresentationWriter } from '../presentation-writer/presentation-writer.ts';
import { RubricWriter } from '../rubric-writer/rubric-writer.ts';
import { helperSupportGuidance, supportAreaGuidance, supportGuidance } from './supports.ts';

const conditionWords = /dyslex|dyscalcul|dysgraph|adhd|autis|asperger|dyspraxi/iu;

describe('the learning-support guidance', () => {
  it('adds nothing when no area is chosen', () => {
    expect(supportGuidance([])).toBeNull();
  });

  it('keeps the standard, keeps answers right and never names a condition', () => {
    const text = supportGuidance(['reading']) ?? '';
    expect(text).toContain('never easier to pass');
    expect(text).toContain('Every answer stays correct.');
    expect(text).toContain('Never name, mention or hint at a disability, diagnosis or condition');
    expect(supportGuidance([...materialSupportAreas])).not.toMatch(conditionWords);
  });

  it('tells the study helper how to explain, in a fixed order, without naming anything about the student', () => {
    expect(helperSupportGuidance([])).toBeNull();
    const text = helperSupportGuidance(['attention', 'reading']) ?? '';
    expect(text.indexOf('Reading')).toBeLessThan(text.indexOf('Attention'));
    expect(text).not.toContain('Math');
    expect(text).toContain('never mention');
    expect(text).toContain('never give the answer');
    expect(helperSupportGuidance([...materialSupportAreas])).not.toMatch(conditionWords);
  });

  it('lists only the chosen areas, always in the same order, so the same choice reads the same', () => {
    const text = supportGuidance(['math', 'reading']) ?? '';
    expect(text).toContain(supportAreaGuidance.reading);
    expect(text).toContain(supportAreaGuidance.math);
    expect(text).not.toContain(supportAreaGuidance.writing);
    expect(text.indexOf(supportAreaGuidance.reading)).toBeLessThan(
      text.indexOf(supportAreaGuidance.math),
    );
    expect(supportGuidance(['reading', 'math'])).toBe(text);
  });

  it('never asks the AI to solve the students’ own math problems', () => {
    expect(supportAreaGuidance.math).toContain('different problem');
    expect(supportAreaGuidance.math).toContain('never work out the problems students must solve');
  });
});

/** The first prompt a writer sent; the fake's replies are not usable, which is fine here. */
const firstPrompt = (llm: FakeLlmClient) => llm.requests[0]?.messages[0];
const unusable = () => {
  const llm = new FakeLlmClient();
  for (let n = 0; n < 6; n += 1) llm.replyWith('not usable');
  return llm;
};
const guidance = supportGuidance(['reading', 'attention']) ?? '';

describe('material written with learning supports', () => {
  it('puts the guidance in the assistant’s cacheable prefix only when areas are chosen', async () => {
    const base = {
      type: 'worksheet',
      subject: 'math',
      grade: '4',
      topic: 'Fractions',
      language: 'en',
    };
    const plain = unusable();
    await new ContentWriter(plain).write(unwrap(createContentRequest(base)));
    const supported = unusable();
    await new ContentWriter(supported).write(
      unwrap(createContentRequest({ ...base, supports: ['attention', 'reading'] })),
    );
    expect(firstPrompt(plain)?.content).not.toContain('Learning supports:');
    expect(firstPrompt(supported)?.stablePrefix).toContain(guidance);
    expect(firstPrompt(supported)?.stablePrefix).not.toContain('Fractions');
    expect(plain.requests[0]?.system).toBe(supported.requests[0]?.system);
  });

  it('adds the guidance to lesson plans, presentations and rubrics only when areas are chosen', async () => {
    const plan = {
      kind: 'weekly',
      subject: 'math',
      grade: '4',
      topic: 'Fractions',
      language: 'en',
      start: '2026-09-07',
    };
    const slides = { topic: 'Volcanoes', subject: 'science', grade: '5', language: 'en' };
    const rubric = { topic: 'Persuasive essay', language: 'en' };
    const supports = ['reading', 'attention'];
    const sent = async (
      draft: (llm: FakeLlmClient, withSupports: boolean) => Promise<unknown>,
    ): Promise<[string, string]> => {
      const plain = unusable();
      await draft(plain, false);
      const supported = unusable();
      await draft(supported, true);
      return [firstPrompt(plain)?.content ?? '', firstPrompt(supported)?.content ?? ''];
    };

    const prompts = [
      await sent((llm, on) =>
        new LessonPlanner(llm).draft(
          unwrap(createDraftRequest({ ...plan, ...(on ? { supports } : {}) })),
        ),
      ),
      await sent((llm, on) =>
        new PresentationWriter(llm).draft(
          unwrap(createPresentationRequest({ ...slides, ...(on ? { supports } : {}) })),
        ),
      ),
      await sent((llm, on) =>
        new RubricWriter(llm).draft(
          unwrap(createRubricRequest({ ...rubric, ...(on ? { supports } : {}) })),
        ),
      ),
    ];
    for (const [plain, supported] of prompts) {
      expect(plain).not.toContain('Learning supports:');
      expect(supported).toContain(guidance);
    }
  });
});
