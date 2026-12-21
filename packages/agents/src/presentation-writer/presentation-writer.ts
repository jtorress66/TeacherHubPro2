import {
  activityKinds,
  maxActivityOptions,
  maxBullets,
  minActivityOptions,
  slideLayouts,
  type PresentationDraft,
  type PresentationRequest,
  type Result,
} from '@thp/domain';
import type { DraftError, LlmClient, PresentationDrafter } from '@thp/ports';
import { draftWithReview } from '../drafting/draft-with-review.ts';
import { languageNames } from '../drafting/language.ts';
import { subjectNames } from '../drafting/subject-names.ts';
import { reviewSlides } from './slides-review.ts';
import { supportGuidance } from '../drafting/supports.ts';

const maxTokens = 16000;

export const slidesSystemPrompt = `You design fun, clear classroom presentations for students.
The teacher reviews and edits every slide before presenting it.
Rules:
- Reply with one JSON object only, exactly in the shape asked for. No text before or after it.
- Write every text value in the language the teacher asks for.
- Use simple words that fit the grade, one idea per slide, and short bullets.
- Never invent statistics, dates, quotes attributed to real people, or facts about students.`;

const activityShape = `,
    "activity": (only on activity slides) {
      "kind": one of ${activityKinds.join(', ')},
      "prompt": string (the question students answer, at most 300 characters),
      "options": [string] (poll and quick_check only: ${String(minActivityOptions)} to ${String(maxActivityOptions)} short choices),
      "answer": number (quick_check only: the position of the right choice in "options", from 0)
    }`;

const shape = (request: PresentationRequest) => `{
  "title": string (the presentation's title, at most 120 characters),
  "slides": [exactly ${String(request.slideCount)} objects: {
    "layout": one of ${slideLayouts.join(', ')},
    "title": string (at most 200 characters),
    "subtitle": string (optional, at most 200 characters),
    "content": string (optional, at most 2000 characters),
    "bullets": [string] (at most ${String(maxBullets)}, each at most 200 characters),
    "emoji": one emoji that fits the slide${request.interactive ? activityShape : ''}
  }]
}`;

/** Activity slides asked for: one in a short deck, two from five slides up. */
export const activitySlidesFor = (slideCount: number): number => (slideCount >= 5 ? 2 : 1);

function activityRules(request: PresentationRequest): string {
  if (!request.interactive) {
    return [
      'End with a slide that checks understanding (questions or a short activity).',
      'No activity slides: leave out "activity".',
    ].join('\n');
  }
  const count = activitySlidesFor(request.slideCount);
  const which =
    count === 2
      ? 'one warm-up near the start (a poll or a word_cloud) and one check at the end'
      : 'one check at the end';
  return [
    `Make exactly ${String(count)} activity slide${count === 1 ? '' : 's'}, which students answer on their own devices when the teacher presents live: ${which}.`,
    'The check at the end is a quick_check with its right answer, a self_check, or an open_answer.',
    'An activity slide uses the "content" layout; its title introduces the activity and "activity.prompt" is the question.',
  ].join('\n');
}

function prompt(request: PresentationRequest): string {
  return [
    `Create a presentation of exactly ${String(request.slideCount)} slides.`,
    [
      `Write in ${languageNames[request.language]}.`,
      `Subject: ${subjectNames[request.subject]}`,
      `Grade: ${request.grade === 'K' ? 'Kindergarten' : request.grade}`,
      `Topic: ${request.topic}`,
    ].join('\n'),
    [
      'The first slide uses the "title" layout. Then teach the topic step by step,',
      'use "two_column" for comparisons and "quote" for one key idea to remember.',
    ].join('\n'),
    activityRules(request),
    ...[supportGuidance(request.supports)].filter((text) => text !== null),
    `Reply with JSON in this shape:\n${shape(request)}`,
  ].join('\n\n');
}

/** Drafts slides for a topic. It only drafts: the teacher edits and saves the presentation. */
export class PresentationWriter implements PresentationDrafter {
  constructor(private readonly llm: LlmClient) {}

  draft(request: PresentationRequest): Promise<Result<PresentationDraft, DraftError>> {
    return draftWithReview(this.llm, {
      system: slidesSystemPrompt,
      prompt: prompt(request),
      maxTokens,
      review: (reply) => reviewSlides(request, reply),
      retry: (problem) =>
        `That reply could not be used: ${problem} Reply again with only the corrected JSON object.`,
    });
  }
}
