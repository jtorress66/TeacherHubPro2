import { materialSupportAreas, type MaterialSupportArea } from '@thp/domain';

/** What each area adds to the material. Fixed text: it never carries class or student data. */
export const supportAreaGuidance: Readonly<Record<MaterialSupportArea, string>> = {
  reading:
    'Reading: short sentences and short paragraphs; text in small chunks under clear headings; key words in **bold** with a plain definition the first time they appear; no long blocks of text.',
  writing:
    'Writing: a word bank of the key terms, sentence starters for written answers, and a simple planning organiser (first, next, last) before any longer writing.',
  math: 'Math: a fully worked example of a different problem before students practise, one step per line, and a description of any picture, number line or model that helps; never work out the problems students must solve.',
  attention:
    'Attention and planning: numbered steps with a checkbox for each, short sections, one task at a time, and a suggested number of minutes for each part.',
  language:
    'Listening and language: simple everyday words, sentence frames for answers, and a written version of every instruction meant to be said aloud.',
  memory:
    'Memory and processing: a short key-facts box at the start, key terms repeated the same way every time, and a quick recap at the end.',
};

/**
 * Added to a request when the teacher picks learning-support areas. The areas come in the
 * catalogue's order, so the same choice always gives the same text (and the same cached prefix).
 * It asks for easier access, never an easier standard, and never names a condition.
 */
export function supportGuidance(areas: readonly MaterialSupportArea[]): string | null {
  const chosen = materialSupportAreas.filter((area) => areas.includes(area));
  if (chosen.length === 0) return null;
  return [
    'Learning supports: some students who will use this material need extra support in the areas below. Build the support into the material itself, so it works for the whole class.',
    '- Keep the same learning goal, standards, content and level of thinking: make the work easier to access, never easier to pass. Every answer stays correct.',
    '- Never name, mention or hint at a disability, diagnosis or condition, and never single out a student.',
    ...chosen.map((area) => `- ${supportAreaGuidance[area]}`),
  ].join('\n');
}
