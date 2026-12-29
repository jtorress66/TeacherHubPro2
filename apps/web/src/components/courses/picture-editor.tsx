'use client';

import { useEffect, useId, useState } from 'react';
import {
  diagramKinds,
  diagramLimits,
  fractionShapes,
  maxCaptionLength,
  maxPictureAltLength,
  maxPictureBytes,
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
import { pictureAccept } from '../../server/picture-size.ts';
import { shrinkPicture } from '../shrink-picture.ts';
import { DiagramView } from './diagram-view.tsx';
import { teacherPictureBase } from './picture-base.ts';

/** What a picture's editor needs to know about the lesson it is in. */
export interface PictureContext {
  readonly locale: Locale;
  readonly courseId: string;
  readonly lessonId: string;
  readonly left: { readonly pictures: number; readonly total: number };
}

export const newId = (): string => crypto.randomUUID();

export const newPicture = (figure: CoursePicture['figure']): CoursePicture => ({
  id: newId(),
  figure,
  alt: '',
  caption: null,
  credit: null,
});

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

const uploadErrors: Readonly<Record<string, MessageKey>> = {
  too_large: 'courses.uploadTooLarge',
  invalid_format: 'courses.uploadInvalid',
};

async function upload(file: File): Promise<{ fileId: string } | { error: MessageKey }> {
  // A moving picture would stop if it were drawn again smaller.
  const small = file.type === 'image/gif' ? file : await shrinkPicture(file, maxPictureBytes);
  const form = new FormData();
  form.append('picture', small, small.name);
  const response = await fetch(teacherPictureBase, { method: 'POST', body: form }).catch(
    () => null,
  );
  const body = (await response?.json().catch(() => null)) as {
    id?: unknown;
    error?: unknown;
  } | null;
  if (response?.ok === true && typeof body?.id === 'string') return { fileId: body.id };
  return { error: uploadErrors[String(body?.error)] ?? 'courses.uploadFailed' };
}

/** Chooses a picture file; big photos are made smaller before they are sent. */
export function UploadPicture(props: {
  readonly locale: Locale;
  readonly label: string;
  readonly onUploaded: (fileId: string) => void;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [state, setState] = useState<'idle' | 'sending' | MessageKey>('idle');
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        type="file"
        accept={pictureAccept}
        disabled={state === 'sending'}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file === undefined) return;
          setState('sending');
          void upload(file).then((sent) => {
            if ('error' in sent) {
              setState(sent.error);
              return;
            }
            setState('idle');
            props.onUploaded(sent.fileId);
          });
        }}
      />
      <p id={`${id}-hint`} className="hint">
        {t('courses.uploadHint')} {t('courses.privacy')}
      </p>
      <p aria-live="polite" className="muted">
        {state === 'sending' ? t('courses.uploading') : null}
      </p>
      {state === 'idle' || state === 'sending' ? null : (
        <p role="alert" className="field-error">
          {t(state)}
        </p>
      )}
    </div>
  );
}

const pollMs = 2000;

/** Describes a scene and asks AI for the illustration, waiting for it here. */
function IllustrationFields(props: {
  readonly context: PictureContext;
  readonly pictureId: string;
  readonly scene: string;
  readonly again: boolean;
  readonly onScene: (scene: string) => void;
  readonly onMade: (fileId: string) => void;
}) {
  const { context, onMade } = props;
  const { locale, courseId, lessonId, left } = context;
  const t = createTranslator(locale);
  const id = useId();
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (jobId === null) return;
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
            setJobId(null);
            if (progress.status === 'done') onMade(progress.fileId);
            else setError(createTranslator(locale)('courses.makeFailed'));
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
    // `onMade` is the page's own function and changes with every render.
    // The job is what decides when to look again.
  }, [jobId, locale, onMade]);

  const busy = asking || jobId !== null;
  return (
    <div className="stack">
      <div className="field">
        <label htmlFor={`${id}-scene`}>{t('courses.scene')}</label>
        <textarea
          id={`${id}-scene`}
          rows={2}
          maxLength={maxSceneLength}
          value={props.scene}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            props.onScene(event.target.value);
          }}
        />
        <p id={`${id}-hint`} className="hint">
          {t('courses.sceneHint')}
        </p>
      </div>
      {error === null ? null : (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {jobId === null ? null : (
        <p role="status" className="notice">
          {t('courses.making')}
        </p>
      )}
      <div>
        <button
          type="button"
          className="button secondary"
          disabled={busy || props.scene.trim() === ''}
          onClick={() => {
            setAsking(true);
            setError(null);
            void makePictureAction(locale, courseId, lessonId, props.pictureId, props.scene)
              .then((asked) => {
                if ('error' in asked) setError(asked.error);
                else setJobId(asked.jobId);
              })
              .catch(() => {
                setError(t('courses.makeFailed'));
              })
              .finally(() => {
                setAsking(false);
              });
          }}
        >
          {t(props.again ? 'courses.makeAgain' : 'courses.make')}
        </button>
      </div>
      <p className="hint">
        {t('courses.picturesLeft', { left: left.pictures, total: left.total })}
      </p>
    </div>
  );
}

/** A picture in a lesson or on a question: what it shows, and the words that go with it. */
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
  const [scene, setScene] = useState(figure.kind === 'wanted' ? figure.scene : '');
  // A changed diagram may no longer be what its words say.
  const [recheck, setRecheck] = useState(false);
  const setFigure = (next: CoursePicture['figure']) => {
    onChange((now) => ({ ...now, figure: next }));
  };
  const [made] = useState(() => (fileId: string) => {
    onChange((now) => ({ ...now, figure: { kind: 'image', fileId, madeBy: 'ai' } }));
  });
  const isAi = figure.kind === 'wanted' || (figure.kind === 'image' && figure.madeBy === 'ai');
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
          if (name === 'alt') setRecheck(false);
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
  return (
    <div className="stack">
      {figure.kind === 'diagram' ? (
        <DiagramFields
          locale={locale}
          diagram={figure.diagram}
          alt={picture.alt}
          onChange={(diagram) => {
            setFigure({ kind: 'diagram', diagram });
            setRecheck(picture.alt !== '');
          }}
        />
      ) : null}
      {figure.kind === 'image' ? (
        <div className="course-picture">
          <img
            src={`${teacherPictureBase}/${encodeURIComponent(figure.fileId)}`}
            alt={picture.alt}
          />
          {figure.madeBy === 'ai' ? <p className="chip">{t('courses.madeWithAi')}</p> : null}
        </div>
      ) : null}
      {figure.kind === 'wanted' ? <p className="notice">{t('courses.wanted')}</p> : null}
      {isAi ? (
        <IllustrationFields
          context={context}
          pictureId={picture.id}
          scene={scene}
          again={figure.kind === 'image'}
          onScene={(next) => {
            setScene(next);
            if (figure.kind === 'wanted') setFigure({ kind: 'wanted', scene: next });
          }}
          onMade={made}
        />
      ) : null}
      {recheck ? (
        <p role="status" className="notice">
          {t('courses.altCheck')}
        </p>
      ) : null}
      {words('alt', 'courses.alt', maxPictureAltLength, 'courses.altHint')}
      <div className="field-row">
        {words('caption', 'courses.caption', maxCaptionLength)}
        {words('credit', 'courses.credit', maxCaptionLength)}
      </div>
      {figure.kind === 'diagram' ? null : (
        <UploadPicture
          locale={locale}
          label={t('courses.replace')}
          onUploaded={(fileId) => {
            setFigure({ kind: 'image', fileId, madeBy: 'teacher' });
          }}
        />
      )}
    </div>
  );
}
