import { describe, expect, it } from 'vitest';
import { pathOf, shotOf, travelSeconds } from './camera.ts';

/** Where the middle of the highlight ends up on the stage after the dive. */
const landing = (shot: ReturnType<typeof shotOf>) => {
  const focus = shot.focus ?? { x: 0, y: 0, width: 0, height: 0 };
  const from = (left: number, size: number, at: number, move: number) =>
    left + size / 2 + move + shot.move.scale * (at - size / 2);
  return {
    x: from(shot.left, shot.width, focus.x + focus.width / 2, shot.move.x),
    y: from(shot.top, shot.height, focus.y + focus.height / 2, shot.move.y),
  };
};

describe('the camera’s dive into a screen', () => {
  it('brings a highlight to the middle of the stage, wherever it is on the screen', () => {
    for (const x of [20, 500, 900]) {
      const at = landing(shotOf('desktop', { x, y: 600, width: 200, height: 60 }));
      expect(at.x).toBeCloseTo(640);
      expect(at.y).toBeCloseTo(432);
    }
  });

  it('comes closer to a small highlight than to a large one, never too close to read', () => {
    const small = shotOf('desktop', { x: 100, y: 100, width: 100, height: 40 });
    const large = shotOf('desktop', { x: 100, y: 100, width: 1100, height: 600 });
    expect(small.move.scale).toBe(2.1);
    expect(large.move.scale).toBeLessThan(small.move.scale);
    expect(large.move.scale).toBeGreaterThan(1);
  });

  it('cuts a highlight at the edge of the screen', () => {
    const shot = shotOf('desktop', { x: 300, y: 400, width: 936, height: 1580 });
    expect((shot.focus?.y ?? 0) + (shot.focus?.height ?? 0)).toBeCloseTo(shot.height);
  });

  it('ignores a highlight that is below the screen, or only a sliver of it', () => {
    expect(shotOf('desktop', { x: 300, y: 1496, width: 800, height: 79 }).focus).toBeNull();
    expect(shotOf('desktop', { x: 300, y: -602, width: 800, height: 634 }).focus).toBeNull();
    expect(shotOf('phone', { x: 39, y: 830, width: 311, height: 146 }).focus).toBeNull();
  });

  it('comes closer to the page below its headline when there is nothing to point at', () => {
    const shot = shotOf('desktop', null);
    expect(shot.move.scale).toBeGreaterThan(1.3);
    const top = shot.top + shot.height / 2 + shot.move.y - (shot.move.scale * shot.height) / 2;
    expect(top).toBeCloseTo(122);
    expect(shotOf('phone', null).move.scale).toBeGreaterThan(1);
  });
});

describe('the camera’s way through a scene', () => {
  const highlight = { x: 300, y: 200, width: 700, height: 300 };

  it('dives into the highlight and stays there for a short line', () => {
    const path = pathOf('desktop', highlight, 5);
    expect(path).toHaveLength(1);
    expect(path[0]?.move).toEqual(shotOf('desktop', highlight).move);
  });

  it('keeps moving through a long one, never resting long nor starting before it arrives', () => {
    for (const seconds of [8, 11, 14, 19]) {
      const path = pathOf('desktop', highlight, seconds);
      expect(path.length).toBeGreaterThan(1);
      path.slice(1).forEach((stop, i) => {
        const rest = stop.at - ((path[i]?.at ?? 0) + travelSeconds);
        expect(rest).toBeGreaterThanOrEqual(0);
        expect(rest).toBeLessThan(5);
      });
      expect((path.at(-1)?.at ?? 0) + travelSeconds).toBeLessThan(seconds);
    }
  });

  it('crosses a screen that has no highlight too', () => {
    const [, second, third] = pathOf('desktop', null, 14);
    expect(second?.move).not.toEqual(third?.move);
  });

  it('leaves a small highlight and comes back to it', () => {
    const [first, second, third] = pathOf(
      'desktop',
      { x: 700, y: 400, width: 200, height: 40 },
      13,
    );
    expect(second?.move.scale).toBeLessThan(1.1);
    expect(third?.move).toEqual(first?.move);
  });

  it('reads a phone downwards, never over the headline beside it', () => {
    const wide = { x: 20, y: 200, width: 350, height: 500 };
    const atItsEdge = { x: 30, y: 300, width: 60, height: 36 };
    const ways = [wide, atItsEdge].flatMap((highlight) => pathOf('phone', highlight, 16));
    for (const { move } of ways) {
      const right = 380 + move.x + (296 * move.scale) / 2;
      expect(right).toBeLessThan(640);
    }
  });
});
