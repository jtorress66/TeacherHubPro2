import type { CoursePicture, LessonPart } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { drawable } from '../../server/diagram-text.ts';
import { Markdown } from '../markdown.tsx';
import { DiagramView } from './diagram-view.tsx';

/** A picture of a lesson, with its words below. `pictures` is the address its files sit under. */
export function CoursePictureView(props: {
  readonly locale: Locale;
  readonly picture: CoursePicture;
  readonly pictures: string;
}) {
  const t = createTranslator(props.locale);
  const { figure, alt, caption, credit } = props.picture;
  if (figure.kind === 'wanted') return null;
  const diagram = figure.kind === 'diagram' ? drawable(figure.diagram) : null;
  if (figure.kind === 'diagram' && diagram === null) return null;
  const isAi = figure.kind === 'image' && figure.madeBy === 'ai';
  return (
    <figure className="course-picture">
      {diagram === null ? (
        <img
          src={
            figure.kind === 'image' ? `${props.pictures}/${encodeURIComponent(figure.fileId)}` : ''
          }
          alt={alt}
          loading="lazy"
        />
      ) : (
        <DiagramView diagram={diagram} alt={alt} />
      )}
      {caption === null && credit === null && !isAi ? null : (
        <figcaption>
          {caption === null ? null : <span>{caption}</span>}
          {credit === null ? null : (
            <span className="muted small">{t('courses.creditLine', { credit })}</span>
          )}
          {isAi ? (
            <span className="muted small" lang={props.locale}>
              {t('courses.madeWithAi')}
            </span>
          ) : null}
        </figcaption>
      )}
    </figure>
  );
}

/** A lesson's reading: its words and pictures, in order. */
export function LessonReading(props: {
  readonly locale: Locale;
  readonly parts: readonly LessonPart[];
  readonly pictures: string;
}) {
  return (
    <div className="course-reading">
      {props.parts.map((part) =>
        part.kind === 'text' ? (
          <div key={part.id} className="lesson-reading">
            <Markdown source={part.text} locale={props.locale} />
          </div>
        ) : (
          <CoursePictureView
            key={part.id}
            locale={props.locale}
            picture={part.picture}
            pictures={props.pictures}
          />
        ),
      )}
    </div>
  );
}
