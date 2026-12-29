'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import {
  diagramKinds,
  diagramLimits,
  fractionShapes,
  illustrated,
  maxCaptionLength,
  maxPictureAltLength,
  maxSceneLength,
  plainShapes,
  type CoursePicture,
  type Diagram,
  type DiagramKind,
} from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { makePictureAction, pictureProgressAction } from '../../app/_lib/course-actions.ts';
import {
  diagramFromText,
  diagramText,
  drawable,
  newDiagramText,
  type DiagramText,
} from '../../server/diagram-text.ts';
import { MoreOptions } from '../more-options.tsx';
import { DiagramView } from './diagram-view.tsx';
import { teacherPictureBase } from './picture-base.ts';
import { UploadButton } from './picture-choices.tsx';

/** What a picture's editor needs to know about the lesson it is in. */
export interface PictureContext {
  readonly locale: Locale;
  readonly courseId: string;
  readonly lessonId: string;
  readonly left: { readonly pictures: number; readonly total: number };
}

const lineHints: Partial<Record<DiagramKind, MessageKey>> = {
  fraction: 'courses.fractionLines',
  number_line: 'courses.linePoints',
  bar_chart: 'courses.barLines',
  timeline: 'courses.eventLines',
  cycle: 'courses.stepLines',
  process: 'courses.stepLines',
};

/** The boxes of a diagram, and the diagram itself drawn as they are filled in. */
function DiagramFields(props: {
  readonly locale: Locale;
  readonly diagram: Diagram;
  readonly alt: string;
  readonly onChange: (diagram: Diagram) => void;
}) {
  const { locale, diagram } = props;
  const t = createTranslator(locale);
  const id = useId();
  // The boxes keep what was typed, even while it cannot be drawn yet.
  const [text, setText] = useState<DiagramText>(() => {
    const known = drawable(diagram);
    return known === null ? newDiagramText(diagram.kind) : diagramText(known);
  });
  const change = (patch: Partial<DiagramText>) => {
    const next = { ...text, ...patch };
    setText(next);
    props.onChange(diagramFromText(next));
  };
  const shown = drawable(diagram);
  const hint = lineHints[text.kind];
  const box = (name: 'from' | 'to' | 'step', label: MessageKey) => (
    <div className="field">
      <label htmlFor={`${id}-${name}`}>{t(label)}</label>
      <input
        id={`${id}-${name}`}
        inputMode="decimal"
        value={text[name]}
        onChange={(event) => {
          change({ [name]: event.target.value });
        }}
      />
    </div>
  );
  return (
    <div className="stack">
      {shown === null ? (
        <p className="notice">{t('courses.diagramBroken')}</p>
      ) : (
        <DiagramView diagram={shown} alt={props.alt || t(`courses.diagram_${shown.kind}`)} />
      )}
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${id}-kind`}>{t('courses.diagramKind')}</label>
          <select
            id={`${id}-kind`}
            value={text.kind}
            onChange={(event) => {
              const kind = diagramKinds.find((one) => one === event.target.value);
              if (kind === undefined) return;
              setText(newDiagramText(kind));
              props.onChange(diagramFromText(newDiagramText(kind)));
            }}
          >
            {diagramKinds.map((kind) => (
              <option key={kind} value={kind}>
                {t(`courses.diagram_${kind}`)}
              </option>
            ))}
          </select>
        </div>
        {text.kind === 'fraction' ? (
          <div className="field">
            <label htmlFor={`${id}-shape`}>{t('courses.fractionShape')}</label>
            <select
              id={`${id}-shape`}
              value={text.shape}
              onChange={(event) => {
                change({ shape: event.target.value });
              }}
            >
              {fractionShapes.map((shape) => (
                <option key={shape} value={shape}>
                  {t(`courses.fraction_${shape}`)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {text.kind === 'number_line' ? (
          <>
            {box('from', 'courses.lineFrom')}
            {box('to', 'courses.lineTo')}
            {box('step', 'courses.lineStep')}
          </>
        ) : null}
      </div>
      {hint === undefined ? null : (
        <div className="field">
          <label htmlFor={`${id}-lines`}>{t(hint)}</label>
          <textarea
            id={`${id}-lines`}
            rows={Math.max(3, text.lines.split('\n').length)}
            value={text.lines}
            onChange={(event) => {
              change({ lines: event.target.value });
            }}
          />
        </div>
      )}
      {text.kind === 'shapes' ? (
        <fieldset className="stack">
          <legend>{t('courses.shapeLines')}</legend>
          {text.shapes.map((row, i) => {
            const set = (patch: Partial<typeof row>) => {
              change({
                shapes: text.shapes.map((one, at) => (at === i ? { ...one, ...patch } : one)),
              });
            };
            return (
              <div key={i} className="shape-row">
                <select
                  aria-label={`${t('courses.fractionShape')} ${String(i + 1)}`}
                  value={row.shape}
                  onChange={(event) => {
                    set({ shape: event.target.value });
                  }}
                >
                  {plainShapes.map((shape) => (
                    <option key={shape} value={shape}>
                      {t(`courses.shape_${shape}`)}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`${t('courses.shapeLabel')} ${String(i + 1)}`}
                  placeholder={t('courses.shapeLabel')}
                  value={row.label}
                  maxLength={diagramLimits.label}
                  onChange={(event) => {
                    set({ label: event.target.value });
                  }}
                />
                {text.shapes.length === 1 ? null : (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t('courses.removeShape', { n: i + 1 })}
                    onClick={() => {
                      change({ shapes: text.shapes.filter((_, at) => at !== i) });
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          {text.shapes.length >= diagramLimits.shapes.max ? null : (
            <div>
              <button
                type="button"
                className="button secondary small"
                onClick={() => {
                  change({ shapes: [...text.shapes, { shape: plainShapes[0], label: '' }] });
                }}
              >
                {t('courses.addShape')}
              </button>
            </div>
          )}
        </fieldset>
      ) : null}
    </div>
  );
}

const pollMs = 2000;

type Making =
  | { readonly state: 'idle' }
  | { readonly state: 'asking' }
  | { readonly state: 'drawing'; readonly jobId: string; readonly scene: string }
  | { readonly state: 'failed'; readonly message: string };

/** Asks AI for an illustration and waits for it, wherever the page is scrolled to meanwhile. */
function useIllustration(
  context: PictureContext,
  pictureId: string,
  onMade: (fileId: string, scene: string) => void,
) {
  const { locale, courseId, lessonId } = context;
  const router = useRouter();
  const [making, setMaking] = useState<Making>({ state: 'idle' });
  const made = useRef(onMade);
  useEffect(() => {
    made.current = onMade;
  });

  useEffect(() => {
    if (making.state !== 'drawing') return;
    const { jobId, scene } = making;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      timer = setTimeout(() => {
        pictureProgressAction(locale, jobId)
          .then((progress) => {
            if (stopped) return;
            if (progress.status === 'working') {
              look();
              return;
            }
            if (progress.status === 'done') {
              setMaking({ state: 'idle' });
              made.current(progress.fileId, scene);
            } else {
              const message = createTranslator(locale)('courses.makeFailed');
              setMaking({ state: 'failed', message });
            }
            // The count of illustrations left.
            router.refresh();
          })
          // A lost connection: look again.
          .catch(look);
      }, pollMs);
    };
    look();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [making, locale, router]);

  const make = (scene: string) => {
    setMaking({ state: 'asking' });
    makePictureAction(locale, courseId, lessonId, pictureId, scene)
      .then((asked) => {
        setMaking(
          'error' in asked
            ? { state: 'failed', message: asked.error }
            : { state: 'drawing', jobId: asked.jobId, scene },
        );
      })
      .catch(() => {
        const message = createTranslator(locale)('courses.makeFailed');
        setMaking({ state: 'failed', message });
      });
  };
  return { making, make };
}

/** One box and one button: what the picture should show, and making it. */
function AskForPicture(props: {
  readonly context: PictureContext;
  readonly scene: string;
  readonly error: string | null;
  readonly onScene: (scene: string) => void;
  readonly onMake: () => void;
}) {
  const { context, scene, error } = props;
  const { left } = context;
  const t = createTranslator(context.locale);
  const id = useId();
  if (left.pictures === 0) return <p className="notice">{t('courses.noneLeft')}</p>;
  return (
    <div className="ask-picture stack">
      {error === null ? null : (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <div className="field">
        <label htmlFor={`${id}-scene`}>{t('courses.scene')}</label>
        <textarea
          id={`${id}-scene`}
          rows={2}
          maxLength={maxSceneLength}
          value={scene}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            props.onScene(event.target.value);
          }}
        />
        <p id={`${id}-hint`} className="hint">
          {t('courses.sceneHint')}
        </p>
      </div>
      <div className="button-row">
        <button
          type="button"
          className="button"
          disabled={scene.trim() === ''}
          onClick={props.onMake}
        >
          {t('courses.make')}
        </button>
        <span className="hint">
          {t('courses.picturesLeft', { left: left.pictures, total: left.total })}
        </span>
      </div>
    </div>
  );
}

/**
 * A picture in a lesson or on a question. Under it, two choices: make a new one with AI, or
 * upload one. The words that go with it follow it, and the optional ones wait under More options.
 */
export function PictureEditor(props: {
  readonly context: PictureContext;
  readonly picture: CoursePicture;
  readonly onChange: (change: (picture: CoursePicture) => CoursePicture) => void;
}) {
  const { context, picture, onChange } = props;
  const { locale } = context;
  const t = createTranslator(locale);
  const id = useId();
  const { figure } = picture;
  const isWanted = figure.kind === 'wanted';
  const [asking, setAsking] = useState(isWanted);
  // The description says what it shows in the course's language; AI's own notes are in English.
  const [scene, setScene] = useState(isWanted && picture.alt === '' ? figure.scene : picture.alt);
  // A changed picture may no longer be what its words say.
  const [recheck, setRecheck] = useState(false);
  const hasWords = picture.caption !== null || picture.credit !== null;
  const setFigure = (next: CoursePicture['figure']) => {
    onChange((now) => ({ ...now, figure: next }));
  };
  const { making, make } = useIllustration(context, picture.id, (fileId, made) => {
    onChange((now) => illustrated(now, fileId, made));
    setAsking(false);
    setRecheck(hasWords);
  });
  const isMaking = making.state === 'asking' || making.state === 'drawing';
  const words = (
    name: 'alt' | 'caption' | 'credit',
    label: MessageKey,
    max: number,
    hint?: MessageKey,
  ) => (
    <div className="field">
      <label htmlFor={`${id}-${name}`}>{t(label)}</label>
      <input
        id={`${id}-${name}`}
        value={picture[name] ?? ''}
        maxLength={max}
        aria-describedby={hint === undefined ? undefined : `${id}-${name}-hint`}
        onChange={(event) => {
          const { value } = event.target;
          setRecheck(false);
          onChange((now) => ({ ...now, [name]: name === 'alt' ? value : value || null }));
        }}
      />
      {hint === undefined ? null : (
        <p id={`${id}-${name}-hint`} className="hint">
          {t(hint)}
        </p>
      )}
    </div>
  );

  const ask =
    asking || isWanted || making.state === 'failed' ? (
      <AskForPicture
        context={context}
        scene={scene}
        error={making.state === 'failed' ? making.message : null}
        onScene={(next) => {
          setScene(next);
          if (isWanted) setFigure({ kind: 'wanted', scene: next });
        }}
        onMake={() => {
          make(scene);
        }}
      />
    ) : null;

  return (
    <div className="stack">
      {isMaking ? (
        <div className="picture-making" role="status">
          <span className="picture-spinner" aria-hidden="true" />
          <strong>{t('courses.making')}</strong>
          <span>{t('courses.makingHint')}</span>
        </div>
      ) : figure.kind === 'diagram' ? (
        <DiagramFields
          locale={locale}
          diagram={figure.diagram}
          alt={picture.alt}
          onChange={(diagram) => {
            setFigure({ kind: 'diagram', diagram });
            setRecheck(picture.alt !== '' || hasWords);
          }}
        />
      ) : figure.kind === 'image' ? (
        <div className="course-picture">
          <img
            src={`${teacherPictureBase}/${encodeURIComponent(figure.fileId)}`}
            alt={picture.alt}
          />
          {figure.madeBy === 'ai' ? <p className="chip">{t('courses.madeWithAi')}</p> : null}
        </div>
      ) : (
        <p className="picture-missing">{t('courses.wanted')}</p>
      )}
      {isMaking ? null : (
        <>
          {/* A new picture asks what it should show first; one that is there, after its buttons. */}
          {isWanted ? ask : null}
          <div className="button-row picture-actions">
            {isWanted ? null : (
              <button
                type="button"
                className="button secondary"
                aria-expanded={asking}
                onClick={() => {
                  setScene(picture.alt);
                  setAsking(!asking);
                }}
              >
                {t('courses.newWithAi')}
              </button>
            )}
            <UploadButton
              locale={locale}
              className="button secondary"
              onUploaded={(fileId) => {
                // Another picture: what was said about the one before would be wrong.
                onChange((now) => ({
                  ...now,
                  figure: { kind: 'image', fileId, madeBy: 'teacher' },
                  alt: '',
                }));
                setAsking(false);
                setRecheck(true);
              }}
            />
          </div>
          <p className="hint">{t('courses.privacy')}</p>
          {isWanted ? null : ask}
        </>
      )}
      {isWanted ? null : (
        <>
          {recheck ? (
            <p role="status" className="notice">
              {t('courses.altCheck')}
            </p>
          ) : null}
          {words('alt', 'courses.alt', maxPictureAltLength, 'courses.altHint')}
          <MoreOptions
            locale={locale}
            contains={[t('courses.caption'), t('courses.credit')]}
            startOpen={hasWords}
          >
            <div className="field-row">
              {words('caption', 'courses.caption', maxCaptionLength)}
              {words('credit', 'courses.credit', maxCaptionLength)}
            </div>
          </MoreOptions>
        </>
      )}
    </div>
  );
}
