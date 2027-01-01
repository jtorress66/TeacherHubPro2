import type { BlogCategory } from './blog.ts';

// The cover the site draws for a post without a photo: TeacherHubPro's dark background, the
// topic in its own colour, and the title. One per language, so each shows its own title.

/** The size link previews (LinkedIn, Facebook, search results) expect. */
export const brandedCoverSize = { width: 1200, height: 630 } as const;

export interface CoverColors {
  readonly background: string;
  readonly accent: string;
}

const background = '#0e131d';

const accents: Readonly<Record<BlogCategory, string>> = {
  'lesson-planning': '#8db1ff',
  grading: '#a3e635',
  homeschooling: '#f472b6',
  families: '#fbbf24',
  'puerto-rico': '#f87171',
  'ai-classroom': '#c084fc',
  schools: '#2dd4bf',
};

export const coverColors = (category: BlogCategory): CoverColors => ({
  background,
  accent: accents[category],
});

/** Characters drawn about twice as wide as a Latin letter (Chinese, Japanese, Korean). */
const wide = /[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/gu;

/** The title's font size in pixels: smaller as the title gets longer, never below 44. */
export function coverTitleSize(title: string): number {
  const width = title.length + (title.match(wide)?.length ?? 0);
  if (width <= 32) return 80;
  if (width <= 56) return 68;
  if (width <= 80) return 58;
  if (width <= 100) return 50;
  return 44;
}
