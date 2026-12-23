import type { DraftRequest } from '@thp/domain';
import { languageNames } from '../drafting/language.ts';
import { subjectNames } from '../drafting/subject-names.ts';
import { supportGuidance } from '../drafting/supports.ts';

export { languageNames };

export const systemPrompt = `You are an expert curriculum designer helping a teacher draft a lesson plan.
The teacher reviews and edits everything you write before using it.
Rules:
- Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
- Write every text value in the language the teacher asks for.
- Cite only standards codes from the list you are given, copied exactly. If none fit, or no list is given, cite none.
- Never invent standards codes, grades, test scores, dates or facts about students.
- Be specific and practical: concrete activities with times and materials, ready to teach.
- Text values are plain text, as they appear in a form and on paper: short sentences, and lists with one item per line starting with "- ". No bold, headings, tables or other Markdown. Use ___ for blanks students fill in.`;

/** The lines every request shares: what to teach, to whom, in which language, and its supports. */
export function requestLines(request: DraftRequest): string[] {
  return [
    `Write in ${languageNames[request.language]}.`,
    ...(request.subject === null ? [] : [`Subject: ${subjectNames[request.subject]}`]),
    `Grade: ${request.grade === 'K' ? 'Kindergarten' : request.grade}`,
    `Topic: ${request.topic}`,
    `Difficulty: ${request.difficulty}`,
    `Class period: ${String(request.durationMinutes)} minutes`,
    ...(request.instructions === null ? [] : [`Teacher's instructions: ${request.instructions}`]),
    ...[supportGuidance(request.supports)].filter((text) => text !== null),
  ];
}
