import { parseMaterialSupports, type MaterialSupportArea } from '../students/material-supports.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import { isGradeLevel, type GradeLevel } from '../standards/common-core.ts';
import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import { presentationThemes, type PresentationTheme, type SlideInput } from './presentation.ts';

export const slideCountRange = { min: 3, max: 12, default: 6 } as const;

/** What a teacher asks the AI to make slides about. It holds no class or student data. */
export interface PresentationRequest {
  readonly topic: string;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly slideCount: number;
  readonly theme: PresentationTheme;
  readonly language: Language;
  /** Whether to add activity slides (polls, quick checks…) for presenting live. */
  readonly interactive: boolean;
  /** Learning-support areas the material is also written for (needs, never conditions). */
  readonly supports: readonly MaterialSupportArea[];
}

export interface PresentationRequestInput {
  readonly topic: string;
  readonly subject: string;
  readonly grade: string;
  readonly slideCount?: number;
  readonly theme?: string;
  readonly language: string;
  /** Activity slides are added unless this is false. */
  readonly interactive?: boolean;
  readonly supports?: readonly string[];
}

/** What the AI drafts: a title and the slides. The teacher edits and saves it. */
export interface PresentationDraft {
  readonly title: string;
  readonly slides: readonly SlideInput[];
}

export function createPresentationRequest(
  input: PresentationRequestInput,
): Result<PresentationRequest, ValidationError> {
  const topic = requiredText('topic', input.topic);
  if (!topic.ok) return topic;
  const subject = input.subject;
  if (!(assistantSubjects as readonly string[]).includes(subject)) {
    return invalid('subject', 'not_allowed');
  }
  if (!isGradeLevel(input.grade)) return invalid('grade', 'not_allowed');
  const slideCount = input.slideCount ?? slideCountRange.default;
  if (!isWholeNumberIn(slideCount, slideCountRange))
    return outOfRange('slideCount', slideCountRange);
  const theme = input.theme ?? presentationThemes[0];
  if (!(presentationThemes as readonly string[]).includes(theme)) {
    return invalid('theme', 'not_allowed');
  }
  if (!isLanguage(input.language)) return invalid('language', 'not_allowed');
  const supports = parseMaterialSupports('supports', input.supports);
  if (!supports.ok) return supports;
  return ok({
    topic: topic.value,
    subject: subject as AssistantSubject,
    grade: input.grade,
    slideCount,
    theme: theme as PresentationTheme,
    language: input.language,
    interactive: input.interactive ?? true,
    supports: supports.value,
  });
}
