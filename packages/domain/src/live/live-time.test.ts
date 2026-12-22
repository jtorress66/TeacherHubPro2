import { describe, expect, it } from 'vitest';
import { liveTools } from '../students/student-tools.ts';
import type { StudentSupport } from '../students/student-profile.ts';
import { listeningSeconds, longestQuestionSeconds, questionTimeFor } from './live-time.ts';

const parts = ['Which planet has the Great Red Spot?', 'Jupiter', 'Earth'];
const player = (supports: readonly StudentSupport[], heard = parts) => ({
  tools: liveTools(supports),
  parts: heard,
});

describe('how long a question takes to hear', () => {
  it('covers the question and every answer, longer for longer texts', () => {
    const seconds = listeningSeconds(parts, false);
    expect(seconds).toBeGreaterThan(6);
    expect(seconds).toBeLessThan(15);
    expect(
      listeningSeconds([...parts, 'A much longer answer to listen to'], false),
    ).toBeGreaterThan(seconds + 3);
  });

  it('takes longer when read more slowly, and in Chinese for the same number of characters', () => {
    expect(listeningSeconds(parts, true)).toBeGreaterThan(listeningSeconds(parts, false));
    expect(listeningSeconds(['哪颗行星最大'], false)).toBeGreaterThan(
      listeningSeconds(['planet'], false),
    );
  });
});

describe('the time for a live question', () => {
  it('stays as the teacher set it when no player needs longer', () => {
    expect(questionTimeFor(20, [])).toBe(20);
    expect(questionTimeFor(20, [player([]), player(['easy_font', 'calculator'])])).toBe(20);
  });

  it('is half as long again when a player has extra time', () => {
    expect(questionTimeFor(20, [player([]), player(['extra_time'])])).toBe(30);
    expect(questionTimeFor(5, [player(['extra_time'])])).toBe(8);
  });

  it('adds the time to hear the question when a player has read-aloud', () => {
    const heard = listeningSeconds(parts, false);
    expect(questionTimeFor(20, [player(['read_aloud'])])).toBe(Math.ceil(20 + heard));
    expect(questionTimeFor(20, [player(['read_aloud', 'slower_speech'])])).toBeGreaterThan(
      Math.ceil(20 + heard),
    );
  });

  it('gives a player with both the listening time, then half as long again', () => {
    const heard = listeningSeconds(parts, false);
    expect(questionTimeFor(20, [player(['read_aloud', 'extra_time'])])).toBe(
      Math.ceil((20 + heard) * 1.5),
    );
  });

  it('is the longest any one player needs, not all of them added up', () => {
    const both = questionTimeFor(20, [player(['read_aloud']), player(['extra_time'])]);
    expect(both).toBe(
      Math.max(
        questionTimeFor(20, [player(['read_aloud'])]),
        questionTimeFor(20, [player(['extra_time'])]),
      ),
    );
  });

  it('never keeps the class waiting beyond the limit, nor below what the teacher set', () => {
    const long = Array.from({ length: 8 }, () => 'word '.repeat(60));
    expect(questionTimeFor(120, [player(['read_aloud', 'extra_time'], long)])).toBe(
      longestQuestionSeconds,
    );
  });
});
