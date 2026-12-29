import {
  courseLimits,
  err,
  ok,
  type CourseOutlineDraft,
  type CourseOutlineRequest,
  type Result,
  type StandardsBook,
} from '@thp/domain';
import type {
  CourseOutlineWriter as CourseOutlineWriterPort,
  DraftError,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text, texts } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';
import { codeLines, codesFor, givenCodes, listName } from '../drafting/standards.ts';
import { subjectNames } from '../drafting/subject-names.ts';

const maxTokens = 8000;

/** The most standards suggested for one lesson: a lesson that teaches everything teaches nothing. */
const maxCodes = 3;

export const courseOutlineSystemPrompt = `You plan school courses for a teacher: units of lessons that build on each other.
The teacher reviews and changes everything before students see it.
Rules:
- Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
- Units and lessons go from the first ideas to the harder ones. No two lessons teach the same thing.
- Titles are short and say what the lesson is about, without numbers such as "Lesson 1".
- Goals speak to the student, as they will read them: one short sentence that starts like "You will" (or the same in the language asked for), in words for their grade. Never "Students will".
- Use only standards codes from the list you are given, copied exactly. Never invent a code.
- Never mention any student, teacher or school.`;

type Request = CourseOutlineRequest & { readonly book: StandardsBook };

const choiceOf = (request: Request) => ({
  standardsList: request.standardsList,
  subject: request.subject,
  grade: request.grade,
  book: request.book,
  ...(request.standardsCourse === null ? {} : { standardsCourse: request.standardsCourse }),
});

const shape = `{ "description": string (one or two sentences for students and families), "units": [ { "title": string, "lessons": [ { "title": string, "goal": string, "minutes": number, "standards": [string, ...] } ] } ] }`;

function prompt(request: Request): { prompt: string; stablePrefix?: string } {
  const codes = codesFor(choiceOf(request));
  // The same for every course of the subject and grade, so it goes first and may be cached.
  const stablePrefix =
    codes.length === 0
      ? ''
      : `${listName(choiceOf(request))} codes for this subject and grade:\n${codeLines(codes)}\n\n`;
  const body = [
    `Plan a course called "${request.title}" with exactly ${String(request.units)} units of exactly ${String(request.lessonsPerUnit)} lessons each.`,
    `Subject: ${subjectNames[request.subject]}. Grade: ${request.grade}.`,
    ...(request.notes === null ? [] : [`The teacher also wants: ${request.notes}`]),
    codes.length === 0
      ? 'There is no list of standards for this subject and grade: give every lesson "standards": [].'
      : `Give every lesson the 1 to ${String(maxCodes)} codes from the list above that it teaches, and cover as many different ones as the lessons allow.`,
    `Write titles, goals and the description in ${languageNames[request.language]}.`,
    `Reply with JSON in this shape:\n${shape}`,
  ].join('\n\n');
  return stablePrefix === ''
    ? { prompt: body }
    : { prompt: `${stablePrefix}${body}`, stablePrefix };
}

/** The outline, or what is wrong with it in plain words. */
export function reviewOutline(
  request: Request,
  reply: LlmResponse,
): Result<CourseOutlineDraft, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; keep goals shorter.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const units = objects(json.units).slice(0, request.units);
  if (units.length < request.units) {
    return err(`Plan ${String(request.units)} units; there were ${String(units.length)}.`);
  }
  const listed = codesFor(choiceOf(request)).length > 0;
  const planned: CourseOutlineDraft['units'][number][] = [];
  for (const [index, unit] of units.entries()) {
    const title = text(unit.title);
    const lessons = objects(unit.lessons).slice(0, request.lessonsPerUnit);
    if (title === null || lessons.length < request.lessonsPerUnit) {
      return err(
        `Unit ${String(index + 1)} needs a title and ${String(request.lessonsPerUnit)} lessons.`,
      );
    }
    const kept: CourseOutlineDraft['units'][number]['lessons'][number][] = [];
    for (const lesson of lessons) {
      const name = text(lesson.title);
      if (name === null || name.length > courseLimits.title) {
        return err(`Every lesson needs a title under ${String(courseLimits.title)} characters.`);
      }
      kept.push({
        title: name,
        objective: text(lesson.goal),
        minutes: typeof lesson.minutes === 'number' ? lesson.minutes : Number.NaN,
        standards: givenCodes(choiceOf(request), texts(lesson.standards)).slice(0, maxCodes),
      });
    }
    planned.push({ title, lessons: kept });
  }
  const lessons = planned.flatMap((unit) => unit.lessons);
  if (listed && lessons.every((lesson) => lesson.standards.length === 0)) {
    return err('No lesson had a code from the list. Copy the codes exactly as they are listed.');
  }
  return ok({ description: text(json.description), units: planned });
}

/**
 * Suggests a course's units and lessons for the teacher to change. It is sent the title, subject,
 * grade, language, sizes, the teacher's wishes and the list's codes: never a class or a student.
 */
export class CourseOutlineWriter implements CourseOutlineWriterPort {
  constructor(private readonly llm: LlmClient) {}

  write(request: Request): Promise<Result<CourseOutlineDraft, DraftError>> {
    return draftWithReview(this.llm, {
      system: courseOutlineSystemPrompt,
      ...prompt(request),
      maxTokens,
      review: (reply) => reviewOutline(request, reply),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
