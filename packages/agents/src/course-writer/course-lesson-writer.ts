import {
  checkCoursePicture,
  checkLessonContent,
  courseLimits,
  diagramLimits,
  err,
  fractionShapes,
  lessonPictureLimits,
  maxPictureAltLength,
  maxSceneLength,
  ok,
  plainShapes,
  type CoursePicture,
  type LessonCheck,
  type LessonWriting,
  type Result,
} from '@thp/domain';
import type {
  CourseLessonRequest,
  CourseLessonWriter as CourseLessonWriterPort,
  DraftError,
  LlmClient,
  LlmResponse,
} from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { objects, parseJsonObject, text, texts, type Json } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';
import { ruleBroken } from '../drafting/rule-broken.ts';
import { subjectNames } from '../drafting/subject-names.ts';
import { wordingFor } from '../game-writer/game-formats.ts';

const maxTokens = 6000;
const questions = { min: 3, max: 5 };

export const courseLessonSystemPrompt = `You write one lesson of a school course, for students to read on their own.
The teacher reviews and edits it before students see it.
Rules:
- Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
- Everything is factually correct and age-appropriate. Never invent facts, quotes, sources, links or standards codes.
- Teach first with a clear example, then ask. Every question can be answered from the lesson.
- Never write placeholders such as "TODO", "Option A" or "lorem ipsum".
- Never mention real students, teachers or schools.
- A picture is there to explain something, never to decorate.`;

const limit = ({ min, max }: { readonly min: number; readonly max: number }) =>
  `${String(min)} to ${String(max)}`;

/** The same for every lesson, so it goes first and may be cached. */
const stablePrefix = `A lesson is a list of parts in reading order, then ${limit(questions)} multiple-choice questions, each with 2 to 4 short options and exactly one right answer.

Parts:
- { "text": string }: one or two short paragraphs. Use **bold** for new words and "- " for lists. No headings.
- { "diagram": {...}, "alt": string, "caption": string or null }: a diagram the app draws exactly from your numbers and words.
- { "illustration": string, "alt": string, "caption": string or null }: a scene for an artist, under ${String(maxSceneLength)} characters. It never holds words, numbers, real people, maps or anything that must be exact.
"alt" describes the picture for a student who cannot see it, in one sentence under 200 characters.

Every lesson has exactly ${String(lessonPictureLimits.illustrations)} illustration, right after the text it shows, and everything in it agrees with that text. Add ${String(lessonPictureLimits.diagrams)} diagram as well when amounts, order or labels matter.

Diagrams (labels up to ${String(diagramLimits.label)} characters, sentences up to ${String(diagramLimits.sentence)}):
- { "kind": "fraction", "shape": ${fractionShapes.map((s) => `"${s}"`).join(' or ')}, "fractions": [ { "shaded": number, "parts": number } ] }: ${limit(diagramLimits.fractions)} fractions, up to ${String(diagramLimits.parts.max)} parts each.
- { "kind": "number_line", "from": number, "to": number, "step": number, "points": [ { "at": number, "label": string } ] }: "to" is reached by whole steps, at most ${String(diagramLimits.ticks)} of them.
- { "kind": "bar_chart", "bars": [ { "label": string, "value": number } ] }: ${limit(diagramLimits.bars)} bars.
- { "kind": "shapes", "shapes": [ { "shape": ${plainShapes.map((s) => `"${s}"`).join(' | ')}, "label": string } ] }: ${limit(diagramLimits.shapes)} shapes.
- { "kind": "timeline", "events": [ { "when": string, "what": string } ] }: ${limit(diagramLimits.events)} events, only dates you are sure of.
- { "kind": "cycle", "steps": [string, ...] } or { "kind": "process", "steps": [string, ...] }: ${limit(diagramLimits.steps)} steps.

Reply with JSON in this shape:
{ "parts": [ ... ], "questions": [ { "prompt": string, "options": [string, ...], "correct": string (copied exactly from options) } ] }

`;

function prompt(request: CourseLessonRequest): string {
  const { standards, before } = request;
  return [
    `${stablePrefix}Write the lesson "${request.title}".`,
    ...(request.objective === null ? [] : [`Goal: ${request.objective}`]),
    `It is in the unit "${request.unitTitle}" of the course "${request.courseTitle}".`,
    `Subject: ${subjectNames[request.subject]}. Grade: ${request.grade}. A student has about ${String(request.minutes)} minutes for all of it.`,
    ...(standards.length === 0
      ? []
      : [
          `It teaches these standards (do not write their codes in the lesson):\n${standards
            .map(
              ({ code, description }) => `${code}${description === null ? '' : `: ${description}`}`,
            )
            .join('\n')}`,
        ]),
    ...(before.length === 0
      ? []
      : [`Lessons before it, to build on and not repeat: ${before.join('; ')}`]),
    `Use ${wordingFor(request.grade)}.`,
    `Write everything in ${languageNames[request.language]}, except each "illustration", which is in English.`,
  ].join('\n');
}

type Part = LessonWriting['parts'][number];

/**
 * A picture the reply asks for, when it would draw right. One that would not is left out: the
 * lesson is worth keeping without it, and a wrong picture teaches the wrong thing.
 */
function pictureIn(part: Json): Part | null {
  const scene = text(part.illustration);
  if (scene === null && typeof part.diagram !== 'object') return null;
  const asked = {
    id: 'picture',
    figure:
      scene === null
        ? { kind: 'diagram', diagram: part.diagram }
        : { kind: 'wanted', scene: scene.slice(0, maxSceneLength) },
    alt: text(part.alt) ?? '',
    caption: text(part.caption),
    credit: null,
  } as CoursePicture;
  const checked = checkCoursePicture('picture', asked);
  if (!checked.ok) return null;
  const { figure, alt, caption } = checked.value;
  return figure.kind === 'image' ? null : { kind: 'picture', picture: { figure, alt, caption } };
}

function partsIn(json: Json): Part[] {
  const parts: Part[] = [];
  const kept = { diagrams: 0, illustrations: 0 };
  for (const part of objects(json.parts)) {
    const words = text(part.text);
    if (words !== null) {
      parts.push({ kind: 'text', text: words });
      continue;
    }
    const picture = pictureIn(part);
    if (picture?.kind !== 'picture') continue;
    const kind = picture.picture.figure.kind === 'wanted' ? 'illustrations' : 'diagrams';
    if (kept[kind] >= lessonPictureLimits[kind]) continue;
    kept[kind] += 1;
    parts.push(picture);
  }
  return parts;
}

const checksIn = (json: Json): LessonCheck[] =>
  objects(json.questions)
    .slice(0, questions.max)
    .map((question) => {
      const options = texts(question.options);
      return {
        prompt: text(question.prompt) ?? '',
        options,
        answer: options.indexOf(text(question.correct) ?? ''),
      };
    });

/** The lesson, or what is wrong with it in plain words. */
export function reviewCourseLesson(reply: LlmResponse): Result<LessonWriting, string> {
  if (reply.stopReason === 'max_tokens') return err('The reply was cut off; write a shorter one.');
  const json = parseJsonObject(reply.text);
  if (json === null) return err('The reply was not one JSON object.');
  const parts = partsIn(json).slice(0, courseLimits.parts);
  if (!parts.some((part) => part.kind === 'text')) return err('The lesson had no text to read.');
  const checks = checksIn(json);
  if (checks.length < questions.min) {
    return err(`Ask ${limit(questions)} questions; there were ${String(checks.length)}.`);
  }
  // The rules every lesson follows; the pictures were checked one by one above.
  const checked = checkLessonContent({
    title: 'Lesson',
    objective: null,
    minutes: courseLimits.minutes.min,
    standards: [],
    items: [],
    parts: parts.flatMap((part, i) =>
      part.kind === 'text' ? [{ id: String(i), kind: 'text' as const, text: part.text }] : [],
    ),
    checks: checks.map((check) => ({ ...check, picture: null })),
  });
  return checked.ok ? ok({ parts, checks }) : err(ruleBroken(checked.error));
}

const hasIllustration = ({ parts }: LessonWriting): boolean =>
  parts.some((part) => part.kind === 'picture' && part.picture.figure.kind === 'wanted');

/** The lesson with an illustration of what it is about, for one that came back without any. */
function withIllustration(writing: LessonWriting, request: CourseLessonRequest): LessonWriting {
  if (hasIllustration(writing)) return writing;
  const about = [request.title, request.objective].filter((words) => words !== null).join('. ');
  const picture = {
    figure: { kind: 'wanted' as const, scene: about.slice(0, maxSceneLength) },
    alt: request.title.slice(0, maxPictureAltLength),
    caption: null,
  };
  return { ...writing, parts: [...writing.parts, { kind: 'picture', picture }] };
}

/**
 * Writes one lesson of a course for the teacher to review: the reading, the pictures it needs and
 * practice questions. It is sent the course, the lesson and its standards: never a class or a
 * student.
 */
export class CourseLessonWriter implements CourseLessonWriterPort {
  constructor(private readonly llm: LlmClient) {}

  async write(request: CourseLessonRequest): Promise<Result<LessonWriting, DraftError>> {
    // A lesson without an illustration is asked for once more, then given one of its topic.
    let askedForOne = false;
    const review = (reply: LlmResponse): Result<LessonWriting, string> => {
      const lesson = reviewCourseLesson(reply);
      if (!lesson.ok || askedForOne || hasIllustration(lesson.value)) return lesson;
      askedForOne = true;
      return err('It had no "illustration". Add one right after the text it shows.');
    };
    const written = await draftWithReview(this.llm, {
      system: courseLessonSystemPrompt,
      prompt: prompt(request),
      stablePrefix,
      maxTokens,
      review,
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
    return written.ok ? ok(withIllustration(written.value, request)) : written;
  }
}
