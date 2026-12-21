import {
  checkProjectContent,
  err,
  ok,
  projectLimits,
  type ProjectContent,
  type Result,
} from '@thp/domain';
import type {
  DraftError,
  LlmClient,
  LlmResponse,
  ProjectRequest,
  ProjectWriter as ProjectWriterPort,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { supportGuidance } from '../drafting/supports.ts';
import { parseJsonObject } from '../drafting/json-reply.ts';
import { languageEvidence, languageNames } from '../drafting/language.ts';

const maxTokens = 4000;
const limits = projectLimits;

export const projectSystemPrompt = `You design real-world learning projects for school classes.
You draft one project on the standards you are given. The teacher reads it as a draft, may change any part, and decides whether students get it.
Rules:
1. Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
2. Build the project around a real problem students could meet in their own community, and make every step practise the given standards. If the teacher gives an angle, use it.
3. Write for students of the class's grade: short, clear sentences and concrete tasks. The scenario speaks to the students ("you").
4. Use only the standard codes you are given, exactly as given; never invent, change or add a standard code.
5. Keep it safe and fair for children: work at school or at home with an adult nearby, nothing dangerous, no going alone to meet strangers, no online accounts or sharing personal details, and only materials a school or home usually has at little or no cost.
6. You are told nothing about any student and the project is the same for the whole class: never mention a student's name, score, grade, level or group.
7. Each part to hand in is something one student writes or describes in words, so it can be read and graded with the rubric. The rubric judges the standards' skills and the quality of the work.
8. Never use placeholders such as [name] or {student}.`;

/** The same for every request, so it goes first and may be cached. */
const stablePrefix = `Reply with JSON in this shape:
{
  "standards": [ string ],
  "title": string,
  "scenario": string,
  "days": [ { "steps": [ string ] } ],
  "materials": [ string ],
  "deliverables": [ string ],
  "criteria": [ { "name": string, "levels": [ string, string, string, string ] } ]
}
- "standards": the standard codes, exactly as given.
- "title": the project's name, under ${String(limits.title)} characters.
- "scenario": the real-world problem the students take on, in 2 to 4 sentences under ${String(limits.scenario)} characters.
- "days": one entry per day, in order, each with ${String(limits.stepsPerDay.min)} to ${String(limits.stepsPerDay.max)} "steps", each step one sentence under ${String(limits.step)} characters.
- "materials": up to ${String(limits.materials)} things needed, each under ${String(limits.material)} characters.
- "deliverables": ${String(limits.deliverables.min)} to ${String(limits.deliverables.max)} things each student hands in, written as tasks under ${String(limits.deliverable)} characters.
- "criteria": the rubric, ${String(limits.criteria.min)} to ${String(limits.criteria.max)} criteria, each with a "name" under ${String(limits.criterionName)} characters and exactly 4 "levels" from best to weakest, each under ${String(limits.descriptor)} characters.

`;

type Review<T> = Result<T, string>;

const placeholder = /\[[^\]]*\]|\{[^}]*\}|<[^>]*>/u;
/** A standard code such as 3.NF.A.1 or CCSS.Math.Content.3.NF.A.1. */
const standardCode = /\b[A-Z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+){2,}\b/gu;

const strings = (value: unknown): string[] | null =>
  Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : null;

function shapeOf(json: Record<string, unknown>, request: ProjectRequest): Review<ProjectContent> {
  const codes = request.standards.map((standard) => standard.code);
  const given = strings(json.standards);
  if (given?.length !== codes.length || !codes.every((code) => given.includes(code))) {
    return err(`Use exactly these "standards": ${codes.join(', ')}.`);
  }
  if (typeof json.title !== 'string') return err('Give "title" as text.');
  if (typeof json.scenario !== 'string') return err('Give "scenario" as text.');
  const days = json.days;
  if (!Array.isArray(days) || days.length !== request.days) {
    return err(`Plan exactly ${String(request.days)} days in "days".`);
  }
  const steps: string[][] = [];
  for (const day of days) {
    const list =
      typeof day === 'object' && day !== null ? strings((day as { steps?: unknown }).steps) : null;
    if (list === null) return err('Give each day\'s "steps" as a list of text.');
    steps.push(list);
  }
  const materials = strings(json.materials);
  if (materials === null) return err('Give "materials" as a list of text.');
  const deliverables = strings(json.deliverables);
  if (deliverables === null) return err('Give "deliverables" as a list of text.');
  if (!Array.isArray(json.criteria)) return err('Give "criteria" as a list.');
  const criteria = [];
  for (const row of json.criteria as unknown[]) {
    const item = typeof row === 'object' && row !== null ? (row as Record<string, unknown>) : {};
    const levels = strings(item.levels);
    if (typeof item.name !== 'string' || levels?.length !== limits.levels) {
      return err('Give each of the "criteria" a "name" and exactly 4 "levels", best first.');
    }
    criteria.push({ name: item.name, descriptors: levels });
  }
  return ok({
    title: json.title,
    scenario: json.scenario,
    days: steps,
    materials,
    deliverables,
    criteria,
  });
}

/** What the domain's check refused, said as an instruction. */
const fixFor: Readonly<Record<string, string>> = {
  title: `Keep "title" under ${String(limits.title)} characters.`,
  scenario: `Write "scenario" in under ${String(limits.scenario)} characters.`,
  days: `Give each day ${String(limits.stepsPerDay.min)} to ${String(limits.stepsPerDay.max)} "steps", each under ${String(limits.step)} characters.`,
  materials: `Give at most ${String(limits.materials)} "materials", each under ${String(limits.material)} characters.`,
  deliverables: `Give ${String(limits.deliverables.min)} to ${String(limits.deliverables.max)} "deliverables", each under ${String(limits.deliverable)} characters.`,
  criteria: `Give ${String(limits.criteria.min)} to ${String(limits.criteria.max)} "criteria", names under ${String(limits.criterionName)} and levels under ${String(limits.descriptor)} characters.`,
};

/** Every text of a project, for the language and safety checks. */
export const projectWords = (project: ProjectContent): string =>
  [
    project.title,
    project.scenario,
    ...project.days.flat(),
    ...project.materials,
    ...project.deliverables,
    ...project.criteria.flatMap((row) => [row.name, ...row.descriptors]),
  ].join('\n');

/** The project in a reply, checked against the request, or what is wrong with it. */
export function reviewProject(reply: LlmResponse, request: ProjectRequest): Review<ProjectContent> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep it shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const shape = shapeOf(json, request);
  if (!shape.ok) return shape;
  const checked = checkProjectContent(shape.value);
  if (!checked.ok) return err(fixFor[checked.error.field] ?? 'Keep every part within its limits.');
  const project = checked.value;
  const words = projectWords(project);
  if (placeholder.test(words)) return err('Write plain words instead of any placeholder.');
  const codes = new Set(request.standards.map((standard) => standard.code));
  const named = words.match(standardCode) ?? [];
  if (named.some((code) => !codes.has(code) && ![...codes].some((c) => c.endsWith(code)))) {
    return err('Name no standard code other than the ones given.');
  }
  const evidence = languageEvidence(words);
  if (evidence.hits > 0 && evidence.language !== request.language) {
    return err(`Write every text in ${languageNames[request.language]}.`);
  }
  return ok(project);
}

/**
 * Drafts a real-world project on a class's standards: the problem, steps by day, materials,
 * what each student hands in and a four-level rubric. It is sent the class's subject and grade,
 * the standards, the teacher's angle, the days and the language: nothing about any student.
 */
export class ProjectWriter implements ProjectWriterPort {
  constructor(private readonly llm: LlmClient) {}

  write(request: ProjectRequest): Promise<Result<ProjectContent, DraftError>> {
    const details = JSON.stringify({
      subject: request.subject,
      grade: request.grade,
      standards: request.standards,
      angle: request.angle,
      days: request.days,
    });
    return draftWithReview(this.llm, {
      system: projectSystemPrompt,
      prompt: [
        `${stablePrefix}Write in ${languageNames[request.language]}.\n\nThe project: ${details}`,
        ...[supportGuidance(request.supports)].filter((text) => text !== null),
      ].join('\n\n'),
      stablePrefix,
      maxTokens,
      review: (reply) => reviewProject(reply, request),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
