import type { FilmScene } from '../film.ts';
import { leaveSeconds, styles } from './styles.ts';

// One page holds the whole film. `window.seek(t)` draws the exact moment `t`: it shows the scenes
// on stage, sets every animation to its time, and draws the dust the camera flies through.

export interface SkyMoment {
  readonly at: number;
  readonly sky: 'night' | 'dawn' | 'day';
}

/** The day sky's colours at a moment, turned this far, so each chapter has its own light. */
export interface HueMoment {
  readonly at: number;
  readonly hue: number;
}

export interface FilmPageInput {
  readonly scenes: readonly FilmScene[];
  readonly seconds: number;
  /** The sky at each moment; it changes smoothly in between. */
  readonly skies: readonly SkyMoment[];
  /** The light at each moment; it turns smoothly in between. */
  readonly hues: readonly HueMoment[];
}

/** A sky's brightness over the film: 1 at its own moments, 0 at the others'. */
function skyKeyframes(input: FilmPageInput, sky: SkyMoment['sky']): string {
  const steps = input.skies.map(
    (moment) =>
      `${((moment.at / input.seconds) * 100).toFixed(3)}%{opacity:${moment.sky === sky ? '1' : '0'}}`,
  );
  return `@keyframes sky-${sky}{${steps.join('')}}.sky-${sky}{animation:sky-${sky} ${input.seconds.toFixed(2)}s linear both}`;
}

// Runs in the page. Plain JavaScript, because the page is a drawing, not a program of its own.
const director = (cuts: readonly number[], hues: readonly HueMoment[]): string => `
(() => {
  const cuts = ${JSON.stringify(cuts)};
  const hues = ${JSON.stringify(hues)};
  const scenes = [...document.querySelectorAll('.scene')].map((el) => ({ el, start: Number(el.dataset.start), end: Number(el.dataset.end) }));
  const world = document.querySelector('.world');
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const dust = Array.from({ length: 190 }, (_, i) => ({ x: chance(i) * 2 - 1, y: chance(i + 500) * 2 - 1, z: chance(i + 900), r: 0.5 + chance(i + 1300) * 1.5, lime: i % 6 === 0 }));
  // How far the camera has flown: steady, with a rush at each change of scene.
  const rush = (t) => cuts.reduce((sum, c) => sum + 0.42 / (1 + Math.exp(-(t - c - 0.15) * 7)), t * 0.028);
  const place = (d, far) => { const z = (((d.z - far) % 1) + 1) % 1 * 0.97 + 0.03; return { x: 640 + (d.x * 300) / z, y: 360 + (d.y * 190) / z, z }; };
  const set = (el, ms) => { for (const a of el.getAnimations({ subtree: true })) { a.pause(); a.currentTime = ms; } };
  const hueAt = (t) => {
    const next = hues.findIndex((h) => h.at > t);
    const b = hues[next === -1 ? hues.length - 1 : next], a = hues[Math.max(0, (next === -1 ? hues.length : next) - 1)];
    return b.at <= a.at ? b.hue : a.hue + (b.hue - a.hue) * Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
  };
  let light = null;
  window.seek = (t) => {
    const hue = hueAt(t);
    if (hue !== light) document.body.style.setProperty('--hue', String(light = hue));
    for (const s of scenes) {
      const on = t >= s.start && t < s.end;
      const shown = s.el.style.display !== 'none';
      if (on !== shown) s.el.style.display = on ? '' : 'none';
      if (on) set(s.el, (t - s.start) * 1000);
    }
    set(world, t * 1000);
    ctx.clearRect(0, 0, 1280, 720);
    const now = rush(t), before = rush(t - 0.045);
    for (const d of dust) {
      const a = place(d, now), b = place(d, before);
      if (b.z < a.z - 0.0001 || a.x < -200 || a.x > 1480) continue;
      const alpha = Math.min(1, (1 - a.z) * 1.15) * Math.min(1, (a.z - 0.03) * 14) * 0.85;
      ctx.strokeStyle = d.lime ? 'rgba(210,245,150,' + alpha + ')' : 'rgba(225,235,255,' + alpha + ')';
      ctx.lineWidth = (d.r * 0.42) / Math.max(0.16, a.z);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x + 0.01, a.y); ctx.stroke();
    }
  };
  window.ready = Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]).then(() => { window.seek(0); return true; });
})();`;

const fontFace = (family: string, file: string, weight: string, range: string): string =>
  `@font-face{font-family:'${family}';src:url('fonts/${file}') format('woff2');font-weight:${weight};unicode-range:${range}}`;
const latin =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const latinExt = 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+1EF2-1EFF';
export const stageFonts = [
  'manrope-latin-wght-normal.woff2',
  'manrope-latin-ext-wght-normal.woff2',
  'playfair-display-latin-700-normal.woff2',
  'playfair-display-latin-ext-700-normal.woff2',
] as const;
const fonts = [
  fontFace('Manrope Variable', stageFonts[0], '200 800', latin),
  fontFace('Manrope Variable', stageFonts[1], '200 800', latinExt),
  fontFace('Playfair Display', stageFonts[2], '700', latin),
  fontFace('Playfair Display', stageFonts[3], '700', latinExt),
].join('');

/**
 * The film's page. A long film has too many pictures for one page, so each camera's page draws
 * only the scenes on stage in its own `part`, all on the whole film's clock.
 */
export function filmPage(
  input: FilmPageInput,
  part: { readonly from: number; readonly to: number } = { from: 0, to: input.seconds },
): string {
  const cuts = input.scenes.slice(1).map((scene) => scene.start);
  const skies = (['night', 'dawn', 'day'] as const).map((sky) => skyKeyframes(input, sky)).join('');
  const scenes = input.scenes
    .filter(
      (scene) => scene.start < part.to && scene.start + scene.seconds + leaveSeconds > part.from,
    )
    .map(
      (scene) =>
        `<section class="scene" style="--s:${scene.seconds.toFixed(2)};display:none" data-start="${scene.start.toFixed(3)}" data-end="${(scene.start + scene.seconds + leaveSeconds).toFixed(3)}">${scene.html}</section>`,
    )
    .reverse()
    .join('');
  return `<!doctype html><meta charset="utf-8"><style>${fonts}${styles}${skies}</style><body><div class="world"><div class="sky sky-night"></div><div class="sky sky-dawn"></div><div class="sky sky-day"></div><div class="aurora"></div></div><canvas width="1280" height="720"></canvas>${scenes}<script>${director(cuts, input.hues)}</script></body>`;
}
