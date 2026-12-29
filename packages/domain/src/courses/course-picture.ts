import { isPictureId, maxPictureAltLength } from '../games/game-picture.ts';
import type { SchoolId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import { checkDiagram, type Diagram } from './diagram.ts';

/** What a picture shows: a diagram the app draws, a picture file, or one still to be made. */
export type PictureFigure =
  | { readonly kind: 'diagram'; readonly diagram: Diagram }
  | { readonly kind: 'image'; readonly fileId: string; readonly madeBy: 'teacher' | 'ai' }
  /** The scene an illustration would show; students never see it until it is a picture. */
  | { readonly kind: 'wanted'; readonly scene: string };

/** A picture in a lesson or on a question, with the words read to students who can't see it. */
export interface CoursePicture {
  readonly id: string;
  readonly figure: PictureFigure;
  readonly alt: string;
  readonly caption: string | null;
  /** Where it came from, as the teacher says. */
  readonly credit: string | null;
}

export const maxSceneLength = 400;
export const maxCaptionLength = 200;

/** Illustrations the AI may draw for one teacher each month. */
export const picturesMonthlyAllowance = 30;

type Checked<T> = Result<T, ValidationError>;

function checkFigure(field: string, figure: PictureFigure): Checked<PictureFigure> {
  switch (figure.kind) {
    case 'diagram': {
      const diagram = checkDiagram(`${field}.diagram`, figure.diagram);
      return diagram.ok ? ok({ kind: 'diagram', diagram: diagram.value }) : diagram;
    }
    case 'image':
      return isPictureId(figure.fileId)
        ? ok({ kind: 'image', fileId: figure.fileId, madeBy: figure.madeBy })
        : invalid(`${field}.picture`, 'invalid_format');
    case 'wanted': {
      const scene = requiredText(`${field}.scene`, figure.scene, maxSceneLength);
      return scene.ok ? ok({ kind: 'wanted', scene: scene.value }) : scene;
    }
  }
}

/** A picture with a safe id, a checked figure and a required, short description. */
export function checkCoursePicture(field: string, picture: CoursePicture): Checked<CoursePicture> {
  if (!isPictureId(picture.id)) return invalid(`${field}.picture`, 'invalid_format');
  const figure = checkFigure(field, picture.figure);
  if (!figure.ok) return figure;
  const alt = requiredText(`${field}.alt`, picture.alt, maxPictureAltLength);
  if (!alt.ok) return alt;
  const caption = optionalText(`${field}.caption`, picture.caption, maxCaptionLength);
  if (!caption.ok) return caption;
  const credit = optionalText(`${field}.credit`, picture.credit, maxCaptionLength);
  if (!credit.ok) return credit;
  return ok({
    id: picture.id,
    figure: figure.value,
    alt: alt.value,
    caption: caption.value,
    credit: credit.value,
  });
}

/**
 * The picture with its new illustration, described by the words it was asked for with: a
 * description of the picture before it would tell students who can't see it something wrong.
 */
export const illustrated = (
  picture: CoursePicture,
  fileId: string,
  scene: string,
): CoursePicture => ({
  ...picture,
  figure: { kind: 'image', fileId, madeBy: 'ai' },
  alt: scene.trim().slice(0, maxPictureAltLength).trim(),
});

/** Whether there is something to see: an illustration still to be made is not shown. */
export const isShown = (picture: CoursePicture): boolean => picture.figure.kind !== 'wanted';

/** Keys start with the school, as every file's do, then the teacher whose pictures they are. */
export const coursePictureKey = (schoolId: SchoolId, teacherId: UserId, fileId: string): string =>
  `course-pictures/${schoolId}/${teacherId}/${fileId}`;
