import { describe, expect, it } from 'vitest';
import { maxDrawingPoints, maxDrawingStrokes } from '@thp/domain';
import {
  addPoint,
  percentOf,
  slideStep,
  startStroke,
  strokePoints,
  wordScale,
} from './lesson-helpers.ts';

describe('drawing strokes', () => {
  it('lists a stroke’s points for an SVG line', () => {
    expect(strokePoints([10, 20, 30, 40])).toBe('10,20 30,40');
  });

  it('draws a single tap as a dot', () => {
    expect(strokePoints([5, 6])).toBe('5,6 5,6');
  });

  it('starts a new stroke where the finger lands', () => {
    expect(startStroke([[1, 2, 3, 4]], [50, 60])).toEqual([
      [1, 2, 3, 4],
      [50, 60],
    ]);
  });

  it('adds a point to the last stroke', () => {
    expect(addPoint([[0, 0]], [100, 0])).toEqual([[0, 0, 100, 0]]);
  });

  it('skips a point too close to the last one', () => {
    const strokes = [[0, 0]];
    expect(addPoint(strokes, [2, 2])).toBe(strokes);
  });

  it('stops at the most points the server accepts', () => {
    const full = [Array.from({ length: maxDrawingPoints * 2 }, (_, i) => i * 10)];
    expect(addPoint(full, [99_999, 99_999])).toBe(full);
  });

  it('stops at the most strokes the server accepts', () => {
    const many = Array.from({ length: maxDrawingStrokes }, () => [1, 1]);
    expect(startStroke(many, [5, 5])).toBe(many);
  });
});

describe('results', () => {
  it('turns a count into a whole percentage of the answers', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(0, 0)).toBe(0);
  });

  it('sizes the most common word largest and a single answer smallest', () => {
    expect(wordScale(5, 5)).toBe(2.5);
    expect(wordScale(1, 5)).toBe(1);
    expect(wordScale(1, 1)).toBe(2.5);
  });
});

describe('changing slides from the keyboard', () => {
  it('moves forward with the right arrow or Page Down', () => {
    expect(slideStep('ArrowRight', 'BODY')).toBe(1);
    expect(slideStep('PageDown', 'BODY')).toBe(1);
  });

  it('moves back with the left arrow or Page Up', () => {
    expect(slideStep('ArrowLeft', 'BODY')).toBe(-1);
    expect(slideStep('PageUp', 'BODY')).toBe(-1);
  });

  it('ignores other keys', () => {
    expect(slideStep('Enter', 'BODY')).toBe(0);
  });

  it('leaves the arrows alone while the teacher is typing in a box', () => {
    expect(slideStep('ArrowRight', 'INPUT')).toBe(0);
    expect(slideStep('ArrowLeft', 'TEXTAREA')).toBe(0);
    expect(slideStep('ArrowLeft', 'SELECT')).toBe(0);
  });
});
