import type { Locale } from '@thp/i18n';
import type { TourDevice } from './demo-tour.ts';

// The tour videos' moving scenes: each scene opens with a second and a half of motion (a 3D panel
// easing in, a headline rising word by word, the narrated part popping out and glowing, title
// cards with floating chips and sparkles). The capture draws each scene as a page in a
// 1280 × 720 window (a 1920 × 1080 frame at 1.5×) and records it frame by frame; the video tool
// then holds the last frame for the rest of the narration.

export const motionFps = 30;
export const motionSeconds = 1.5;
export const motionFrames = motionFps * motionSeconds;

export type SceneTheme = 'dark' | 'light';

/** Chapters take turns: dark, light, dark… */
export const sceneTheme = (chapterIndex: number): SceneTheme =>
  chapterIndex % 2 === 0 ? 'dark' : 'light';

export interface Headline {
  readonly lead: string;
  readonly accent: string;
}

/**
 * Splits a headline for its accent pill: the last two words (the last one of three; a headline of
 * one or two words is all accent). Chinese and other languages without spaces split by word.
 */
export function accentParts(title: string, locale: Locale): Headline {
  const words = [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(title)];
  const wordStarts = words.filter((part) => part.isWordLike === true).map((part) => part.index);
  const count = wordStarts.length;
  const take = count <= 2 ? count : count === 3 ? 1 : 2;
  const cut = wordStarts[count - take] ?? 0;
  return { lead: title.slice(0, cut).trim(), accent: title.slice(cut).trim() };
}

/** A highlighted area, in a frame's own pixels. */
export interface FrameArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Frame sizes in pixels: laptop screens at 1.5×, phone screens at 2×. */
const frameSize: Readonly<Record<TourDevice, { width: number; height: number }>> = {
  desktop: { width: 1920, height: 1200 },
  phone: { width: 780, height: 1688 },
};

/** How a screen sits in its panel: its drawn size, the part shown, and where the pop-out goes. */
export interface PanelView {
  readonly width: number;
  readonly height: number;
  /** How much of the screen's height the panel shows. */
  readonly window: number;
  /** How far the screen is moved up so the highlight is in view. */
  readonly offset: number;
  readonly pop: FrameArea | null;
}

const laptopWidth = 980;
const laptopWindow = 520;
const phoneHeight = 540;

export function panelView(device: TourDevice, shown: FrameArea | null): PanelView {
  const size = frameSize[device];
  // The page can be longer than the window: a highlight is cut at the screen's bottom edge, and
  // left out when it starts below it.
  const focus =
    shown === null || shown.y >= size.height
      ? null
      : { ...shown, height: Math.min(shown.height, size.height - shown.y) };
  const scale = device === 'desktop' ? laptopWidth / size.width : phoneHeight / size.height;
  const width = size.width * scale;
  const height = size.height * scale;
  const window = device === 'desktop' ? laptopWindow : height;
  const centre = focus === null ? 0 : (focus.y + focus.height / 2) * scale;
  const offset = Math.min(height - window, Math.max(0, centre - window / 2));
  return {
    width,
    height,
    window,
    offset,
    pop:
      focus === null
        ? null
        : {
            x: Math.round(focus.x * scale),
            y: Math.round(focus.y * scale - offset),
            width: Math.round(focus.width * scale),
            height: Math.round(focus.height * scale),
          },
  };
}

const escape = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const px = (value: number): string => `${value.toFixed(1)}px`;

/** Words that rise one after another, from `start` seconds. */
const risingWords = (text: string, start: number): string =>
  text
    .split(/\s+/u)
    .filter(Boolean)
    .map(
      (word, index) =>
        `<span class="tm-word" style="animation-delay:${(start + index * 0.07).toFixed(2)}s">${escape(word)}</span>`,
    )
    .join(' ');

const sparkles = [
  { x: 7, y: 14, size: 18, delay: 0.1 },
  { x: 92, y: 10, size: 14, delay: 0.25 },
  { x: 88, y: 78, size: 20, delay: 0.4 },
  { x: 4, y: 70, size: 12, delay: 0.5 },
  { x: 30, y: 93, size: 10, delay: 0.6 },
]
  .map(
    (s) =>
      `<svg class="tm-sparkle" viewBox="0 0 24 24" aria-hidden="true" style="left:${String(s.x)}%;top:${String(s.y)}%;width:${String(s.size)}px;height:${String(s.size)}px;animation-delay:${String(s.delay)}s"><path d="M12 0c1 6 5 11 12 12-7 1-11 6-12 12-1-6-5-11-12-12 7-1 11-6 12-12z"/></svg>`,
  )
  .join('');

const styles = `
*{box-sizing:border-box}
.tm-stage{position:fixed;inset:0;overflow:hidden;font-family:var(--font-body);
  --m-ink:#f8fafc;--m-soft:#cbd5e1;--m-pill:rgb(109 139 255 / 18%);--m-pill-line:rgb(143 176 255 / 45%);
  --m-grad:linear-gradient(90deg,#9db7ff,#c4f07a);--m-chip:rgb(255 255 255 / 8%);--m-chip-line:rgb(255 255 255 / 16%);
  background:radial-gradient(circle at 18% 12%,#1d4ed8 0%,transparent 42%),
    radial-gradient(circle at 88% 92%,#4d7c0f 0%,transparent 38%),#0e131d;color:var(--m-ink)}
.tm-stage[data-theme="light"]{--m-ink:#0f172a;--m-soft:#475569;--m-pill:#dfe7ff;--m-pill-line:#b8c8ff;
  --m-grad:linear-gradient(90deg,#1d4ed8,#4d7c0f);--m-chip:#ffffff;--m-chip-line:#d7def0;
  background:radial-gradient(circle at 15% 10%,#c7d6ff 0%,transparent 45%),
    radial-gradient(circle at 90% 95%,#dcf5b8 0%,transparent 40%),#f1f4fb}
.tm-headline,.tm-title{color:var(--m-ink)}
.tm-headline{position:absolute;left:0;right:0;top:34px;margin:0;text-align:center;
  font-family:var(--font-display);font-size:50px;line-height:1.15;font-weight:700;letter-spacing:-.01em}
.tm-word{display:inline-block;animation:tm-rise .55s cubic-bezier(.2,.8,.2,1) both}
.tm-accent{display:inline-block;margin-left:.2em;padding:.02em .35em .08em;border-radius:.45em;
  background:var(--m-pill);box-shadow:inset 0 0 0 2px var(--m-pill-line);
  animation:tm-pill .6s cubic-bezier(.2,1.4,.4,1) .45s both}
.tm-accent>span{background:var(--m-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.tm-scene3d{position:absolute;left:0;right:0;top:132px;display:flex;justify-content:center;perspective:1600px}
.tm-panel{position:relative;transform-style:preserve-3d;transform-origin:50% 0;
  animation:tm-panel .9s cubic-bezier(.2,.8,.2,1) .05s both}
.tm-desktop{border-radius:14px;background:#1f2937;padding-top:26px;
  box-shadow:0 0 0 1px rgb(255 255 255 / 10%),0 40px 80px -20px rgb(15 23 42 / 60%),0 0 60px rgb(59 108 255 / 25%)}
.tm-desktop::before{content:"";position:absolute;left:14px;top:9px;width:44px;height:9px;
  background:radial-gradient(circle,#f87171 4px,transparent 5px) 0 0/15px 9px repeat-x}
.tm-phone{border-radius:38px;background:#111827;padding:10px;
  box-shadow:0 0 0 2px rgb(255 255 255 / 12%),0 40px 80px -20px rgb(15 23 42 / 60%),0 0 60px rgb(59 108 255 / 25%)}
.tm-window{position:relative;overflow:hidden;background-repeat:no-repeat;transform-style:preserve-3d}
.tm-desktop .tm-window{border-radius:0 0 12px 12px}
.tm-phone .tm-window{border-radius:30px}
.tm-dim{position:absolute;inset:0;background:rgb(8 12 22 / 38%);animation:tm-fade .4s ease .75s both}
.tm-pop{position:absolute;border-radius:10px;background-repeat:no-repeat;
  animation:tm-pop .55s cubic-bezier(.2,1.3,.4,1) .75s both}
.tm-sparkle{position:absolute;fill:#ffffff;filter:drop-shadow(0 0 6px rgb(196 240 122 / 80%));
  animation:tm-twinkle .8s ease both}
.tm-stage[data-theme="light"] .tm-sparkle{fill:#6d8bff;filter:drop-shadow(0 0 6px rgb(109 139 255 / 60%))}
.tm-card{position:absolute;inset:0;display:grid;place-items:center;padding:0 120px;text-align:center}
.tm-kicker{display:inline-flex;align-items:center;gap:12px;margin:0 0 18px;font-weight:800;
  letter-spacing:.08em;text-transform:uppercase;color:#a3e635;animation:tm-fade .5s ease .1s both}
.tm-stage[data-theme="light"] .tm-kicker{color:#3f6212}
.tm-title{margin:0 0 18px;font-family:var(--font-display);font-size:60px;line-height:1.1;font-weight:700}
.tm-text{max-width:780px;margin:0 auto;font-size:24px;line-height:1.45;color:var(--m-soft);
  animation:tm-fade .6s ease .6s both}
.tm-chip{position:absolute;padding:8px 16px;border-radius:999px;background:var(--m-chip);
  box-shadow:inset 0 0 0 1px var(--m-chip-line),0 10px 24px -10px rgb(15 23 42 / 45%);
  font-weight:700;font-size:17px;white-space:nowrap;animation:tm-float .6s cubic-bezier(.2,1.2,.4,1) both}
.tm-footer{position:absolute;left:0;right:0;bottom:16px;margin:0;text-align:center;font-size:14px;color:var(--m-soft)}
@keyframes tm-rise{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
@keyframes tm-pill{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}
@keyframes tm-panel{from{opacity:0;transform:translateY(90px) rotateX(24deg) scale(.92)}
  to{opacity:1;transform:rotateX(7deg)}}
@keyframes tm-fade{from{opacity:0}to{opacity:1}}
@keyframes tm-pop{from{transform:none;box-shadow:none}
  to{transform:translateZ(70px) scale(1.12);
    box-shadow:0 0 0 3px #a3e635,0 0 0 9px rgb(163 230 53 / 22%),0 24px 50px -10px rgb(15 23 42 / 55%),0 0 46px rgb(109 139 255 / 55%)}}
@keyframes tm-twinkle{0%{opacity:0;transform:scale(0) rotate(-30deg)}60%{opacity:1;transform:scale(1.15)}
  100%{opacity:.85;transform:scale(.8) rotate(15deg)}}
@keyframes tm-float{from{opacity:0;transform:translateY(24px) scale(.85)}to{opacity:1;transform:none}}
`;

const page = (theme: SceneTheme, body: string): string =>
  `<style>${styles}</style><div class="tm-stage" data-theme="${theme}">${sparkles}${body}</div>`;

const headlineHtml = (headline: Headline): string => {
  const accent =
    headline.accent === ''
      ? ''
      : `<span class="tm-accent"><span>${escape(headline.accent)}</span></span>`;
  return `<h1 class="tm-headline">${risingWords(headline.lead, 0.1)}${accent}</h1>`;
};

/** A screen of the app in a tilted panel, its headline above, the narrated part popping out. */
export function screenScene(input: {
  readonly headline: Headline;
  /** Where the page loads the screen's frame from. */
  readonly image: string;
  readonly device: TourDevice;
  readonly focus: FrameArea | null;
  readonly theme: SceneTheme;
}): string {
  const view = panelView(input.device, input.focus);
  const picture = escape(`url("${input.image}")`);
  const size = `${px(view.width)} ${px(view.height)}`;
  const pop =
    view.pop === null
      ? ''
      : `<div class="tm-dim"></div><div class="tm-pop" style="left:${px(view.pop.x)};top:${px(view.pop.y)};width:${px(view.pop.width)};height:${px(view.pop.height)};background-image:${picture};background-size:${size};background-position:${px(-view.pop.x)} ${px(-(view.pop.y + view.offset))}"></div>`;
  const panel = `<div class="tm-panel tm-${input.device}"><div class="tm-window" style="width:${px(view.width)};height:${px(view.window)};background-image:${picture};background-size:${size};background-position:0 ${px(-view.offset)}">${pop}</div></div>`;
  return page(input.theme, `${headlineHtml(input.headline)}<div class="tm-scene3d">${panel}</div>`);
}

/** Where a title card's chips float, around its words. */
const chipSlots = [
  { left: 6, top: 9 },
  { left: 38, top: 5 },
  { left: 70, top: 11 },
  { left: 5, top: 76 },
  { left: 40, top: 80 },
  { left: 70, top: 75 },
] as const;

/** A title card: kicker and logo, the title rising, its words, chips and sparkles. */
export function cardScene(input: {
  readonly kicker: string;
  readonly title: string;
  readonly text: string;
  readonly footer: string;
  readonly chips: readonly string[];
  readonly theme: SceneTheme;
}): string {
  const chips = input.chips
    .slice(0, chipSlots.length)
    .map((chip, index) => {
      const slot = chipSlots[index] ?? chipSlots[0];
      return `<span class="tm-chip" style="left:${String(slot.left)}%;top:${String(slot.top)}%;animation-delay:${(0.35 + index * 0.1).toFixed(2)}s">${escape(chip)}</span>`;
    })
    .join('');
  return page(
    input.theme,
    `${chips}<div class="tm-card"><div><p class="tm-kicker"><img src="/brand/logo-mark.png" alt="" width="44" height="44"><span>${escape(input.kicker)}</span></p><h1 class="tm-title">${risingWords(input.title, 0.2)}</h1><p class="tm-text">${escape(input.text)}</p></div></div><p class="tm-footer">${escape(input.footer)}</p>`,
  );
}
