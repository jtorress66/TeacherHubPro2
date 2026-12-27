import { cycle } from '../cycle.ts';
import type { Focus } from '../manifest.ts';
import { pathOf, shotOf, travelSeconds, type Device, type Move } from './camera.ts';
import { escape, headlineHtml, px, risingWords, secs, type Headline } from './text.ts';

// The videos' scenes, each a piece of HTML whose every movement is a CSS animation, so the camera
// (stage-page.ts) can set any moment of it exactly. A scene lasts `seconds`; its leaving plays
// after that, over the next scene's arrival, so the film never cuts to black.

const picture = (src: string, className: string, style = ''): string =>
  `<img class="${className}" src="${escape(src)}" alt="" decoding="sync"${style === '' ? '' : ` style="${style}"`}>`;

const pointer = (x: number, y: number, at: number): string =>
  `<div class="pointer" style="--px:${px(x)};--py:${px(y)};animation-delay:${secs(at)}"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M4 2l15 11.5-6.6 1 3.7 7-3 1.5-3.6-7.1L4 21z" fill="#fff" stroke="#0b1020" stroke-width="1.4"/></svg><i style="animation-delay:${secs(at + 0.95)}"></i></div>`;

const placed = ({ x, y, scale }: Move): string =>
  `transform:translate(${px(x)},${px(y)}) scale(${scale.toFixed(3)})`;

/** The camera's way as an animation of its own, named so scenes keep theirs apart. */
function travel(name: string, input: Parameters<typeof screenScene>[0]): string {
  const share = (at: number) =>
    `${((Math.min(at, input.seconds) / input.seconds) * 100).toFixed(2)}%`;
  const ease = 'animation-timing-function:cubic-bezier(.55,.04,.2,1)';
  let from: Move = { x: 0, y: 0, scale: 1 };
  const steps = pathOf(input.device, input.focus, input.seconds).map(({ at, move }) => {
    const leaving = `${share(at)}{${placed(from)};${ease}}`;
    from = move;
    return `${leaving}${share(at + travelSeconds)}{${placed(move)}}`;
  });
  return `<style>@keyframes ${name}{0%{transform:none}${steps.join('')}100%{${placed(from)}}}</style>`;
}

/** A screen of the app: it flies in from afar, then the camera dives into the part that counts. */
export function screenScene(input: {
  readonly headline: Headline;
  readonly image: string;
  readonly device: Device;
  readonly focus: Focus | null;
  readonly seconds: number;
  /** Which way the panel leans, so scenes that follow each other take turns. */
  readonly side: 1 | -1;
  /** Paper falls once the camera has arrived. */
  readonly cheer?: boolean;
}): string {
  const shot = shotOf(input.device, input.focus);
  const dive = pathOf(input.device, input.focus, input.seconds)[0]?.at ?? 0;
  const way = `way-${input.image.replace(/[^a-z0-9]/giu, '-')}-${input.seconds.toFixed(2).replace('.', '-')}`;
  const spot =
    shot.focus === null
      ? ''
      : `<div class="spot" style="left:${px(shot.focus.x)};top:${px(shot.focus.y)};width:${px(shot.focus.width)};height:${px(shot.focus.height)};--k:${(1 / shot.move.scale).toFixed(3)};animation-delay:${secs(dive + 0.75)}"></div>`;
  // A hand on the screen, for highlights small enough to be something one presses.
  const hand =
    shot.focus !== null && input.device === 'desktop' && shot.focus.height * shot.move.scale < 240
      ? pointer(640 + Math.min(260, shot.focus.width * shot.move.scale * 0.3), 432, dive + 0.7)
      : '';
  const vars = [`--side:${String(input.side)}`, `--dive:${secs(dive)}`].join(';');
  return `${travel(way, input)}<div class="screen ${input.device}" style="${vars}"><div class="rig"><div class="arrive"><div class="orbit"><div class="dive" style="left:${px(shot.left)};top:${px(shot.top)};width:${px(shot.width)};height:${px(shot.height)};animation-name:${way}"><div class="panel">${picture(input.image, 'shot')}${spot}<div class="sheen"></div></div></div></div></div></div>${hand}${input.cheer === true ? confetti(dive + 0.8) : ''}<div class="scrim"></div><h1 class="headline">${headlineHtml(input.headline, 0.35)}</h1></div>`;
}

/** Where the evening's papers settle around the clock. */
const paperSlots = [
  { x: 205, y: 160, turn: -11 },
  { x: 1072, y: 172, turn: 9 },
  { x: 232, y: 552, turn: 7 },
  { x: 1052, y: 560, turn: -8 },
  { x: 640, y: 602, turn: 3 },
] as const;

/** The opening: a late clock, and the week's work drifting in around it. */
export function nightScene(input: {
  readonly clock: string;
  readonly title: string;
  readonly papers: readonly string[];
  readonly seconds: number;
}): string {
  const step = Math.max(0.5, (input.seconds - 2.6) / paperSlots.length);
  const papers = input.papers
    .slice(0, paperSlots.length)
    .map((paper, index) => {
      const slot = paperSlots[index] ?? paperSlots[0];
      const at = 1.1 + index * step;
      return `<div class="paper" style="left:${px(slot.x)};top:${px(slot.y)};--turn:${String(slot.turn)}deg;--gx:${px(640 - slot.x)};--gy:${px(360 - slot.y)};animation-delay:${secs(at)}"><div class="paper-in" style="animation-delay:${secs(-index * 1.3)}"><b>${escape(paper)}</b><s></s><s></s><s></s></div></div>`;
    })
    .join('');
  return `<div class="night">${papers}<div class="centre"><p class="clock">${escape(input.clock)}</p><h1 class="big">${risingWords(input.title, 0.7)}</h1></div></div>`;
}

/** The turn: light breaks over the horizon and the name appears. */
export function dawnScene(input: { readonly title: Headline; readonly name: string }): string {
  return `<div class="dawn"><div class="sun"></div><div class="rays"></div><div class="centre"><img class="mark" src="logo.png" alt="" decoding="sync"><h1 class="big">${headlineHtml(input.title, 0.5)}</h1><p class="name">${escape(input.name)}</p></div></div>`;
}

export interface Thumb {
  readonly image: string;
  readonly device: Device;
}

/** A long question takes smaller letters, so it stays on two lines between the rings. */
const sizeOf = ({ lead, accent }: Headline): string =>
  lead.length + accent.length > 44 ? 'big long' : 'big';

/** A chapter's opening question, with the chapter's own screens circling behind it. */
export function ringScene(input: {
  readonly kicker: string;
  readonly question: Headline;
  readonly title: string;
  readonly footer: string;
  readonly thumbs: readonly Thumb[];
  readonly seconds: number;
}): string {
  const around = 8;
  // Two rings turning opposite ways, above and below the question, so the words stay clear.
  const ring = (row: 0 | 1): string =>
    Array.from({ length: input.thumbs.length === 0 ? 0 : around }, (_, index) => {
      const place = index + row * 3;
      const thumb = cycle(input.thumbs, place);
      return `<div class="ring-card ${thumb.device}" style="transform:translate(-50%,-50%) rotateY(${String((360 / around) * index)}deg) translateZ(820px)">${picture(thumb.image, 'shot')}</div>`;
    }).join('');
  return `<div class="ringed"><div class="rig"><div class="ring-arrive"><div class="ring upper">${ring(0)}</div><div class="ring lower">${ring(1)}</div></div></div><div class="veil"></div><div class="centre"><p class="kicker"><img src="logo.png" alt="" decoding="sync"><span>${escape(input.kicker)}</span></p><h1 class="${sizeOf(input.question)}">${headlineHtml(input.question, 0.35)}</h1><p class="under" style="animation-delay:${secs(Math.min(2.4, input.seconds * 0.4))}">${escape(input.title)}</p></div><p class="foot"><span>${escape(input.footer)}</span></p></div>`;
}

const wallColumns = 8;
const wallRows = 5;

/** The ending: the camera pulls back over a wall of every screen, and the invitation lands. */
export function finaleScene(input: {
  readonly title: Headline;
  readonly address: string;
  /** The invitation's button; null for an ending that only shows the name. */
  readonly button: string | null;
  readonly footer: string;
  readonly thumbs: readonly Thumb[];
}): string {
  const wide = input.thumbs.filter((thumb) => thumb.device === 'desktop');
  const tiles = Array.from({ length: wide.length === 0 ? 0 : wallColumns * wallRows }, (_, i) =>
    picture(cycle(wide, i).image, 'tile'),
  ).join('');
  return `<div class="finale"><div class="rig"><div class="wall">${tiles}</div></div><div class="veil"></div><div class="centre"><img class="mark" src="logo.png" alt="" decoding="sync"><h1 class="big">${headlineHtml(input.title, 0.5)}</h1>${input.button === null ? '' : `<p class="cta">${escape(input.button)}</p>`}<p class="address">${escape(input.address)}</p></div><p class="foot"><span>${escape(input.footer)}</span></p></div>`;
}

export interface Piece {
  readonly name: string;
  /** Which kind it is, for its colour. */
  readonly kind: number;
}

/** One sentence types itself, then the week deals out of it, day by day. */
export function weekScene(input: {
  readonly headline: Headline;
  readonly sentence: string;
  /** Each day with what is made for it. */
  readonly days: readonly { readonly name: string; readonly pieces: readonly Piece[] }[];
  readonly seconds: number;
}): string {
  const letters = Array.from(input.sentence);
  const typing = Math.min(2.1, input.seconds * 0.42);
  const typed = letters
    .map(
      (letter, i) =>
        `<span style="animation-delay:${secs(0.55 + (typing * i) / letters.length)}">${escape(letter)}</span>`,
    )
    .join('');
  const dealt = 0.55 + typing + 0.15;
  const cards = input.days
    .map((day, i) => {
      const side = i - (input.days.length - 1) / 2;
      const at = dealt + i * 0.17;
      const pieces = day.pieces
        .map(
          (piece, j) =>
            `<li style="animation-delay:${secs(at + 0.45 + j * 0.1)}"><i style="--c:${String(piece.kind)}"></i>${escape(piece.name)}</li>`,
        )
        .join('');
      return `<div class="day" style="--x:${px(side * 226)};--away:${px(-Math.abs(side) * -46)};--lean:${String(side * -11)}deg;animation-delay:${secs(at)}"><div style="animation-delay:${secs(-i * 0.9)}"><b>${escape(day.name)}</b><ul>${pieces}</ul></div></div>`;
    })
    .join('');
  return `<div class="week"><h1 class="headline">${headlineHtml(input.headline, 0.2)}</h1><div class="prompt">${typed}<em></em></div><div class="flash" style="animation-delay:${secs(dealt - 0.15)}"></div><div class="rig"><div class="deck">${cards}</div></div></div>`;
}

/** Where each phone of the crowd floats, the nearest last so it is drawn on top. */
const crowd = [
  { x: -500, y: 40, z: -420, turn: 30 },
  { x: 520, y: -10, z: -380, turn: -30 },
  { x: -285, y: -14, z: -170, turn: 19 },
  { x: 300, y: 26, z: -150, turn: -19 },
  { x: 0, y: 24, z: 60, turn: 0 },
] as const;

/** The same game on many phones at once: a class playing together. */
export function crowdScene(input: { readonly headline: Headline; readonly image: string }): string {
  const phones = crowd
    .map(
      (at, i) =>
        `<div class="crowd-phone" style="--to:translate3d(${String(at.x)}px,${String(at.y)}px,${String(at.z)}px) rotateY(${String(at.turn)}deg);animation-delay:${secs(0.1 + (crowd.length - i) * 0.13)}"><div class="panel" style="animation-delay:${secs(-i * 1.1)}">${picture(input.image, 'shot')}<u style="animation-delay:${secs(2 + ((i * 7) % 5) * 0.42)}"></u></div></div>`,
    )
    .join('');
  return `<div class="crowd"><div class="rig"><div class="sway">${phones}</div></div><h1 class="headline">${headlineHtml(input.headline, 0.35)}</h1></div>`;
}

const hellos = ['Hello', 'Hola', 'Bonjour', 'Olá', 'Hallo', 'Ciao', '你好'] as const;
const helloSlots = [
  { x: 640, y: 372, size: 150 },
  { x: 268, y: 236, size: 104 },
  { x: 1000, y: 226, size: 96 },
  { x: 228, y: 512, size: 88 },
  { x: 1036, y: 500, size: 100 },
  { x: 470, y: 616, size: 84 },
  { x: 820, y: 622, size: 96 },
] as const;

/** "Hello" arriving from the distance in every language the app speaks. */
export function helloScene(headline: Headline): string {
  const words = hellos
    .map((word, i) => {
      const slot = helloSlots[i] ?? helloSlots[0];
      return `<div class="hello" style="left:${px(slot.x)};top:${px(slot.y)};font-size:${px(slot.size)};--h:${String(i * 47)};animation-delay:${secs(0.25 + i * 0.2)}"><span style="animation-delay:${secs(-i * 0.8)}">${word}</span></div>`;
    })
    .join('');
  return `<div class="hellos">${words}<h1 class="headline">${headlineHtml(headline, 0.55)}</h1></div>`;
}

/** Paper falling for a right answer. */
export function confetti(at: number): string {
  const pieces = Array.from({ length: 70 }, (_, i) => {
    const spread = ((i * 61) % 140) - 70;
    const lift = 260 + ((i * 97) % 330);
    const delay = at + ((i * 13) % 10) * 0.025;
    return `<i style="--dx:${String(spread * 11)}px;--up:${String(-lift)}px;--spin:${String(((i * 137) % 900) - 450)}deg;--h:${String((i * 67) % 360)};animation-delay:${secs(delay)}"></i>`;
  }).join('');
  return `<div class="confetti">${pieces}</div>`;
}
