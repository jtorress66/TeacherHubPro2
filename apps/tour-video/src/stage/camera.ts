import { cycle } from '../cycle.ts';
import type { Focus } from '../manifest.ts';

// Where the camera goes on a screen of the app: first the whole screen, then a dive into the part
// the narrator talks about. Everything is in the stage's own pixels (1280 × 720).

export type Device = 'desktop' | 'phone';

/** Each device's screen, in CSS pixels, as the capture takes it. */
export const screenSize: Readonly<Record<Device, { width: number; height: number }>> = {
  desktop: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
};

interface Placement {
  /** The panel's drawn width, and the stage point its middle sits at. */
  readonly width: number;
  readonly centre: { readonly x: number; readonly y: number };
  /** Where the dive puts the middle of the highlight, and the room it may fill. */
  readonly target: { readonly x: number; readonly y: number };
  readonly room: { readonly width: number; readonly height: number };
  readonly closest: number;
}

const placements: Readonly<Record<Device, Placement>> = {
  desktop: {
    width: 880,
    centre: { x: 640, y: 414 },
    target: { x: 640, y: 432 },
    room: { width: 1080, height: 440 },
    closest: 2.1,
  },
  phone: {
    width: 296,
    centre: { x: 380, y: 364 },
    target: { x: 372, y: 372 },
    room: { width: 480, height: 520 },
    closest: 1.55,
  },
};

const farthest = 1.12;
/** The least of a highlight, in the screen's pixels, that is worth a look. */
const smallest = 24;
const smallestTall = 70;
/** Where the stage below a headline begins. */
const belowHeadline = 122;

export interface Shot {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly top: number;
  /** The highlight on the panel, or null when the whole screen is the point. */
  readonly focus: Focus | null;
  /** The dive: how far the panel moves and grows about its middle. */
  readonly move: Move;
}

/** How far the panel moves and grows about its middle. */
export interface Move {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

/** The part of a highlight that is on the captured screen; null when none of it is. */
function visible(device: Device, focus: Focus | null): Focus | null {
  if (focus === null) return null;
  const size = screenSize[device];
  const x = Math.max(0, focus.x);
  const y = Math.max(0, focus.y);
  const width = Math.min(size.width, focus.x + focus.width) - x;
  const height = Math.min(size.height, focus.y + focus.height) - y;
  // A sliver of something is not worth a look.
  const enough = width >= smallest && height >= Math.min(focus.height, smallestTall);
  return enough ? { x, y, width, height } : null;
}

export function shotOf(device: Device, highlight: Focus | null): Shot {
  const size = screenSize[device];
  const place = placements[device];
  const scale = place.width / size.width;
  const height = size.height * scale;
  const seen = visible(device, highlight);
  const base = {
    width: place.width,
    height,
    left: place.centre.x - place.width / 2,
    top: place.centre.y - height / 2,
  };
  if (seen === null) {
    // Nothing to point at: come closer until the page fills the stage below its headline.
    if (device === 'phone') return { ...base, focus: null, move: { x: 0, y: 0, scale: farthest } };
    const scale = 1.42;
    const y = belowHeadline + (height * scale) / 2 - place.centre.y;
    return { ...base, focus: null, move: { x: 0, y, scale } };
  }
  const focus = {
    x: seen.x * scale,
    y: seen.y * scale,
    width: seen.width * scale,
    height: seen.height * scale,
  };
  const zoom = Math.min(
    place.closest,
    Math.max(farthest, Math.min(place.room.width / focus.width, place.room.height / focus.height)),
  );
  return {
    ...base,
    focus,
    move: {
      // A phone moves only up and down, so it never slides under the headline beside it.
      x:
        place.target.x -
        place.centre.x -
        (device === 'phone' ? 0 : zoom * (focus.x + focus.width / 2 - place.width / 2)),
      y: place.target.y - place.centre.y - zoom * (focus.y + focus.height / 2 - height / 2),
      scale: zoom,
    },
  };
}

/** A place on the camera's way, reached `at` seconds into the scene. */
export interface Stop {
  readonly at: number;
  readonly move: Move;
}

/** How long the camera takes from one place to the next. */
export const travelSeconds = 1.5;
/** It rests this long, or a little longer, before it moves on. */
const restSeconds = 2.1;
const whole: Move = { x: 0, y: 0, scale: 1.04 };

/**
 * The camera's way through a scene, so a long one never stands still: into the highlight, across
 * it, back out to the whole screen, and in again for as long as the narrator speaks.
 */
export function pathOf(device: Device, highlight: Focus | null, seconds: number): Stop[] {
  const shot = shotOf(device, highlight);
  const first = Math.min(2.6, Math.max(1.3, seconds * 0.24));
  const { width, height } = shot;
  const place = placements[device];
  /** The move that brings a point of the panel to the target. */
  const toward = (x: number, y: number, scale: number): Move => ({
    x: place.target.x - place.centre.x - scale * (x - width / 2),
    y: place.target.y - place.centre.y - scale * (y - height / 2),
    scale,
  });
  const part = shot.focus ?? {
    x: width * 0.24,
    y: height * 0.12,
    width: width * 0.7,
    height: height * 0.7,
  };
  const closer = Math.min(place.closest * 1.12, shot.move.scale * 1.3);
  // A phone is only as wide as its words: it is read downwards. Something small enough to be seen
  // whole up close is left and come back to.
  const across = [0.34, 0.66].map((share) =>
    toward(
      part.x + part.width * (device === 'phone' ? 0.5 : share),
      part.y + part.height * share,
      device === 'phone' ? shot.move.scale : closer,
    ),
  );
  const small = shot.focus !== null && shot.move.scale >= place.closest;
  const way = small ? [whole, shot.move] : [...across, whole, shot.move];
  const last = seconds - travelSeconds * 0.6;
  const step = travelSeconds + restSeconds;
  const count = Math.max(0, Math.floor((last - first - travelSeconds) / step + 0.25));
  // The stops share the time that is left, so the last one is not cut short.
  const gap = count === 0 ? 0 : (last - first - travelSeconds) / count;
  return [
    { at: first, move: shot.move },
    ...Array.from({ length: count }, (_, i) => ({
      at: Number((first + travelSeconds + gap * i + (gap - travelSeconds) / 2).toFixed(2)),
      move: cycle(way, i),
    })),
  ];
}
