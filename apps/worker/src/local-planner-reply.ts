import type { LlmRequest } from '@thp/ports';

// The scripted reply the local stand-in gives the lesson planner, so local runs and E2E tests
// draft a plan without calling Claude. It uses Markdown, as Claude sometimes does unasked. It cites the first official code the prompt offers.

/** The first official code a prompt offers, from its list of codes. */
export const firstCode = (prompt: string): string | undefined =>
  /codes (?:you may cite|for this subject and grade)[^\n]*\n([^:\s]+):/.exec(prompt)?.[1];

const day = (theme: string, minutes: number) => ({
  theme,
  dok: [1, 2],
  activities: [{ type: 'brainstorming', notes: `**${theme}** (${String(minutes)} min)` }],
  materials: ['notebook'],
  notes: `**${theme}**\n\n| Step | Minutes |\n|---|---|\n| ${theme} | ${String(minutes)} |\n\nExit ticket: I learned ___`,
});

const weekly = (prompt: string) => {
  const code = firstCode(prompt);
  return {
    unit: 'Local draft unit',
    objective: 'Students explain the topic in their own words.',
    skills: ['Vocabulary', 'Reasoning'],
    standards: code === undefined ? [] : [code],
    expectations: '**Success criteria:**\n- I can show my work.',
    days: [
      day('Introduction', 10),
      day('Guided practice', 15),
      day('Independent practice', 20),
      day('Mastery', 20),
      day('Assessment', 15),
    ],
  };
};

const conversational = {
  title: 'Local draft lesson',
  topic: 'Everyday conversation',
  learningObjectives: 'Students greet and introduce themselves.',
  materials: 'Name cards',
  hook: 'Find someone who ___',
  learningGoal: 'I can introduce myself.',
  closure: 'Pair role play',
  notes: 'Practice: "Hello, my name is ___."',
};

export function localPlannerReply(request: LlmRequest): string {
  const prompt = request.messages[0]?.content ?? '';
  return JSON.stringify(
    prompt.includes('Conversational English') ? conversational : weekly(prompt),
  );
}
