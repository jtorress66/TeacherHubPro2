import { describe, expect, it } from 'vitest';
import { createPresentationRequest, type PresentationRequest } from '@thp/domain';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { PresentationWriter } from './presentation-writer.ts';
import { reviewSlides } from './slides-review.ts';

const request = (overrides: Partial<Parameters<typeof createPresentationRequest>[0]> = {}) =>
  unwrap(
    createPresentationRequest({
      topic: 'Volcanoes',
      subject: 'science',
      grade: '5',
      slideCount: 3,
      language: 'es',
      ...overrides,
    }),
  );

const check = {
  kind: 'quick_check',
  prompt: '¿Qué sube por el volcán?',
  options: ['Agua', 'Magma'],
  answer: 1,
};
/** Slides with a quick check at the end, as an interactive request needs. */
const slides = (count = 3, activity: Record<string, unknown> | null = check) => [
  { layout: 'title', title: 'Volcanes', subtitle: 'Montañas de fuego', emoji: '🌋' },
  ...Array.from({ length: count - 1 }, (_, i) => ({
    layout: 'content',
    title: `Parte ${String(i + 1)}`,
    content: 'El magma sube.',
    bullets: ['Magma', 'Presión'],
    emoji: '🔥',
    ...(i === count - 2 && activity !== null ? { activity } : {}),
  })),
];
const reply = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ title: 'Volcanes', slides: slides(), ...overrides });

const review = (text: string, req: PresentationRequest = request()) =>
  reviewSlides(req, { text, stopReason: 'end' });

describe('PresentationWriter', () => {
  it('asks for the exact number of slides in the teacher’s language, with only the request', async () => {
    const llm = new FakeLlmClient().replyWith(reply());
    await new PresentationWriter(llm).draft(request());

    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('exactly 3 slides');
    expect(prompt).toContain('Write in Spanish (español).');
    expect(prompt).toContain('Subject: Science');
    expect(prompt).toContain('Grade: 5');
    expect(prompt).toContain('Topic: Volcanoes');
    expect(prompt).toContain('title, content, image_left, image_right, two_column, quote');
    expect(prompt).toContain('poll, word_cloud, open_answer, draw, quick_check, self_check');
  });

  it('asks for no activity slides when the teacher turned them off', async () => {
    const llm = new FakeLlmClient().replyWith(reply({ slides: slides(3, null) }));
    await new PresentationWriter(llm).draft(request({ interactive: false }));
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).not.toContain('quick_check');
    expect(prompt).toContain('No activity slides');
  });

  it('asks for one activity slide in a short deck and two in a longer one', async () => {
    const short = new FakeLlmClient().replyWith(reply());
    await new PresentationWriter(short).draft(request());
    expect(short.requests[0]?.messages[0]?.content).toContain('exactly 1 activity slide');
    const long = new FakeLlmClient().replyWith(reply({ slides: slides(6) }));
    await new PresentationWriter(long).draft(request({ slideCount: 6 }));
    expect(long.requests[0]?.messages[0]?.content).toContain('exactly 2 activity slides');
  });

  it('returns the drafted slides', async () => {
    const llm = new FakeLlmClient().replyWith(`\`\`\`json\n${reply()}\n\`\`\``);
    const draft = unwrap(await new PresentationWriter(llm).draft(request()));

    expect(draft.title).toBe('Volcanes');
    expect(draft.slides).toHaveLength(3);
    expect(draft.slides[0]).toMatchObject({ layout: 'title', emoji: '🌋' });
  });

  it('retries with the reason, then gives up with invalid_output', async () => {
    const short = reply({ slides: slides(2) });
    const llm = new FakeLlmClient().replyWith(short).replyWith(short);
    expect(await new PresentationWriter(llm).draft(request())).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
    expect(llm.requests[1]?.messages[2]?.content).toContain('exactly 3 slides');
  });
});

describe('reviewSlides', () => {
  it('blanks an emoji that is not one emoji and trims extra bullets, rather than failing', () => {
    const odd = slides();
    odd[1] = {
      ...odd[1],
      emoji: 'fire',
      bullets: Array.from({ length: 10 }, (_, i) => `b${String(i)}`),
    } as (typeof odd)[number];
    const draft = review(reply({ slides: odd }));

    expect(draft.ok && draft.value.slides[1]).toMatchObject({ emoji: '' });
    expect(draft.ok && draft.value.slides[1]?.bullets).toHaveLength(8);
  });

  it('keeps an activity slide, with its question, choices and right answer', () => {
    const draft = review(reply());
    expect(draft.ok && draft.value.slides[2]?.activity).toEqual(check);
  });

  it('asks again when an interactive deck has no activity slide', () => {
    const result = review(reply({ slides: slides(3, null) }));
    expect(!result.ok && result.error).toMatch(/activity slide/);
  });

  it('drops activities from a deck the teacher wanted without them', () => {
    const draft = review(reply(), request({ interactive: false }));
    expect(draft.ok && draft.value.slides.every((slide) => slide.activity === undefined)).toBe(
      true,
    );
  });

  it('names a wrong activity so the model can fix it', () => {
    const wrong = slides(3, { kind: 'quick_check', prompt: '¿?', options: ['A', 'B'], answer: 5 });
    const result = review(reply({ slides: wrong }));
    expect(!result.ok && result.error).toMatch(/"slides.2.activity.answer"/);
  });

  it('falls back to the topic when the reply has no title', () => {
    const draft = review(reply({ title: '' }));
    expect(draft.ok && draft.value.title).toBe('Volcanoes');
  });

  it.each([
    ['a cut-off reply', null, /cut off/],
    ['no JSON', 'Here are your slides', /not one JSON object/],
    ['no slides array', JSON.stringify({ title: 'x' }), /exactly 3 slides/],
    ['the wrong count', reply({ slides: slides(4) }), /exactly 3 slides/],
    [
      'a first slide that is not a title slide',
      reply({ slides: [...slides()].reverse() }),
      /first slide/,
    ],
    [
      'an unknown layout',
      reply({ slides: [slides()[0], { layout: 'video', title: 'x' }, slides()[1]] }),
      /"slides.1.layout"/,
    ],
    [
      'an over-long title',
      reply({ slides: [slides()[0], { layout: 'content', title: 'x'.repeat(300) }, slides()[1]] }),
      /"slides.1.title" is too long/,
    ],
  ])('rejects %s', (_, text, problem) => {
    const result =
      text === null
        ? reviewSlides(request(), { text: reply(), stopReason: 'max_tokens' })
        : review(text);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(problem);
  });
});
