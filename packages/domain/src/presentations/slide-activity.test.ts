import { describe, expect, it } from 'vitest';
import type { PresentationId, SchoolId, UserId } from '../shared/ids.ts';
import { toGoogleSlides } from './google-slides.ts';
import {
  blankSlide,
  createPresentation,
  slidesFromJson,
  type Slide,
  type SlideInput,
} from './presentation.ts';
import {
  activityKinds,
  activitySlideCount,
  checkActivity,
  maxActivityOptions,
  startActivity,
  withActivityText,
  type ActivityInput,
} from './slide-activity.ts';

const check = (input: ActivityInput) => checkActivity('activity', input);
const failed = (input: ActivityInput) => {
  const result = check(input);
  return result.ok ? null : result.error;
};

describe('slide activities', () => {
  it('offers six kinds of activity', () => {
    expect(activityKinds).toEqual([
      'poll',
      'word_cloud',
      'open_answer',
      'draw',
      'quick_check',
      'self_check',
    ]);
  });

  it.each(['word_cloud', 'open_answer', 'draw', 'self_check'] as const)(
    'a %s activity needs only its question',
    (kind) => {
      expect(check({ kind, prompt: '  What do you notice?  ' })).toEqual({
        ok: true,
        value: { kind, prompt: 'What do you notice?' },
      });
      expect(failed({ kind, prompt: ' ' })).toEqual({ field: 'activity.prompt', code: 'required' });
    },
  );

  it('a poll keeps two to six choices, dropping blank ones', () => {
    expect(
      check({ kind: 'poll', prompt: 'Favourite season?', options: ['Summer', ' ', 'Winter'] }),
    ).toEqual({
      ok: true,
      value: { kind: 'poll', prompt: 'Favourite season?', options: ['Summer', 'Winter'] },
    });
    expect(failed({ kind: 'poll', prompt: 'Pick one', options: ['Only one'] })?.code).toBe(
      'out_of_range',
    );
    const seven = Array.from({ length: maxActivityOptions + 1 }, (_, i) => `Choice ${String(i)}`);
    expect(failed({ kind: 'poll', prompt: 'Pick one', options: seven })?.field).toBe(
      'activity.options',
    );
  });

  it('a quick check knows its right answer, which must be one of the choices', () => {
    expect(
      check({ kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 1 }),
    ).toEqual({
      ok: true,
      value: { kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 1 },
    });
    expect(
      failed({ kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 2 }),
    ).toEqual({ field: 'activity.answer', code: 'out_of_range' });
    expect(failed({ kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'] })?.field).toBe(
      'activity.answer',
    );
  });

  it('keeps the right answer on the same choice when blank lines are dropped', () => {
    expect(
      check({ kind: 'quick_check', prompt: '2 + 2?', options: ['3', ' ', '4'], answer: 2 }),
    ).toEqual({
      ok: true,
      value: { kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 1 },
    });
    expect(
      failed({ kind: 'quick_check', prompt: '2 + 2?', options: ['3', ' ', '4'], answer: 1 }),
    ).toEqual({ field: 'activity.answer', code: 'out_of_range' });
  });

  it('refuses an activity kind it does not know', () => {
    expect(failed({ kind: 'escape_room', prompt: 'Go' })).toEqual({
      field: 'activity.kind',
      code: 'not_allowed',
    });
  });

  it('turns an activity into plain slide text for exports, without giving the answer away', () => {
    const slide = {
      ...blankSlide('content', 'Check'),
      content: 'Think first.',
      activity: { kind: 'quick_check', prompt: '2 + 2?', options: ['3', '4'], answer: 1 },
    } as const;
    const plain = withActivityText(slide);
    expect(plain.content).toBe('Think first.\n2 + 2?');
    expect(plain.bullets).toEqual(['A. 3', 'B. 4']);
    expect(plain.activity).toBeNull();
    const deck = toGoogleSlides({
      id: 'p1' as PresentationId,
      schoolId: 's1' as SchoolId,
      teacherId: 'u1' as UserId,
      name: 'Deck',
      topic: null,
      subject: null,
      grade: null,
      theme: 'ocean',
      slides: [slide],
      standards: [],
      classIds: [],
      language: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    });
    expect(deck.slides[0]?.body.map((line) => line.text)).toEqual([
      'Think first.',
      '2 + 2?',
      'A. 3',
      'B. 4',
    ]);
    const plainSlide = blankSlide('content', 'Plain');
    expect(withActivityText(plainSlide)).toBe(plainSlide);
  });
});

describe('switching a slide’s activity in the editor', () => {
  it('starts a new activity with an empty question, and two empty choices when it has choices', () => {
    expect(startActivity('word_cloud', null)).toEqual({ kind: 'word_cloud', prompt: '' });
    expect(startActivity('poll', null)).toEqual({ kind: 'poll', prompt: '', options: ['', ''] });
    expect(startActivity('quick_check', null)).toEqual({
      kind: 'quick_check',
      prompt: '',
      options: ['', ''],
      answer: 0,
    });
  });

  it('keeps the question and choices the teacher already wrote', () => {
    const poll = {
      kind: 'poll',
      prompt: 'Best fruit?',
      options: ['Mango', 'Guava', 'Lime'],
    } as const;
    expect(startActivity('quick_check', poll)).toEqual({ ...poll, kind: 'quick_check', answer: 0 });
    expect(startActivity('open_answer', poll)).toEqual({
      kind: 'open_answer',
      prompt: 'Best fruit?',
    });
    expect(startActivity('none', poll)).toBeNull();
  });
});

describe('presentations with activity slides', () => {
  const input = (slides: readonly SlideInput[]) => ({
    id: 'p1' as PresentationId,
    schoolId: 's1' as SchoolId,
    teacherId: 'u1' as UserId,
    name: 'Deck',
    slides,
    now: new Date(0),
  });

  it('keeps a slide’s activity, and a slide without one has none', () => {
    const created = createPresentation(
      input([
        { layout: 'title', title: 'Seasons' },
        {
          layout: 'content',
          title: 'Warm-up',
          activity: { kind: 'word_cloud', prompt: 'Winter?' },
        },
      ]),
    );
    expect(created.ok && created.value.slides.map((s) => s.activity)).toEqual([
      null,
      { kind: 'word_cloud', prompt: 'Winter?' },
    ]);
  });

  it('names the slide whose activity is wrong', () => {
    const created = createPresentation(
      input([{ layout: 'content', title: 'Poll', activity: { kind: 'poll', prompt: 'Pick' } }]),
    );
    expect(created).toEqual({
      ok: false,
      error: { field: 'slides.0.activity.options', code: 'out_of_range' },
    });
  });

  it('reads slides saved before activities existed as having none', () => {
    const saved: unknown[] = [
      {
        layout: 'content',
        title: 'Old',
        subtitle: null,
        content: null,
        emoji: '',
        bullets: [],
        transition: 'fade',
      },
    ];
    expect(slidesFromJson(saved)[0]?.activity).toBeNull();
  });
});

describe('counting a presentation’s question slides', () => {
  const slide = (activity: Slide['activity']): Slide => ({
    ...blankSlide('content', 'Slide'),
    activity,
  });

  it('counts only the slides students answer on', () => {
    expect(
      activitySlideCount([
        slide(null),
        slide({ kind: 'word_cloud', prompt: 'Winter?' }),
        slide({ kind: 'poll', prompt: 'Pick', options: ['A', 'B'] }),
      ]),
    ).toBe(2);
  });

  it('finds none in a presentation made only of plain slides', () => {
    expect(activitySlideCount([slide(null), slide(null)])).toBe(0);
  });
});
