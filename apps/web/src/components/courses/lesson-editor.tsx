'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import {
  courseLimits,
  type CourseCheck,
  type CourseItem,
  type CoursePicture,
  type LessonContent,
  type LessonPart,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { saveLessonAction, type LessonSaveState } from '../../app/_lib/course-actions.ts';
import type { StandardsOptions } from '../../server/plan-standards-options.ts';
import { BoldField } from '../bold-field.tsx';
import { CategoryCodesPicker } from '../category-codes-picker.tsx';
import { CodesBox } from '../codes-box.tsx';
import { Field } from '../forms.tsx';
import { MoreOptions } from '../more-options.tsx';
import { ListChoice, nameOfSubject } from '../plan-standards.tsx';
import { chosenOf, chooseList } from '../standards-selection.ts';
import {
  newId,
  newPicture,
  PictureEditor,
  UploadPicture,
  type PictureContext,
} from './picture-editor.tsx';
import { newDiagramText, diagramFromText } from '../../server/diagram-text.ts';

/** Something of the teacher's a lesson can open. */
export interface EditorMaterial {
  readonly kind: CourseItem['kind'];
  readonly id: string;
  readonly title: string;
  readonly className: string | null;
}

const codesId = 'lesson-standards';

/** The standards of the lesson, from the course's list or typed. */
function Standards(props: {
  readonly locale: Locale;
  readonly options: StandardsOptions;
  readonly codes: readonly string[];
  readonly onCodes: (codes: readonly string[]) => void;
}) {
  const { locale, options } = props;
  const t = createTranslator(locale);
  const [selection, setSelection] = useState(() => chooseList(options.start, options));
  const [first] = useState(props.codes);
  const chosen = chosenOf(selection);
  return (
    <MoreOptions
      locale={locale}
      title={t('courses.lessonStandards')}
      contains={props.codes.length === 0 ? [t('courses.noCodes')] : props.codes}
    >
      <ListChoice
        locale={locale}
        prefix={codesId}
        options={options}
        selection={selection}
        onSelect={setSelection}
      />
      <CodesBox initial={first} described={options.described} onCodes={props.onCodes}>
        <Field
          id={codesId}
          name="standards"
          label={t('courses.codes')}
          hint={t('planner.codesHint')}
          defaultValue={first.join(', ')}
          code
        />
        {chosen === null ? null : (
          <CategoryCodesPicker
            locale={locale}
            selection={chosen}
            withCodes={null}
            domain={null}
            categoryLabel={nameOfSubject(t, chosen.list, chosen.subject)}
            inputId={codesId}
          />
        )}
      </CodesBox>
    </MoreOptions>
  );
}

/** Words of the reading, with bold. The box keeps what is typed, so it starts from the first text. */
function TextPart(props: {
  readonly name: string;
  readonly label: string;
  readonly text: string;
  readonly boldLabel: string;
  readonly onText: (text: string) => void;
}) {
  const [first] = useState(props.text);
  return <BoldField {...props} text={first} multiline />;
}

/** One question: its choices, which one is right, and a picture when it asks about one. */
function Question(props: {
  readonly context: PictureContext;
  readonly n: number;
  readonly check: CourseCheck;
  readonly error: string | null;
  readonly onChange: (change: (check: CourseCheck) => CourseCheck) => void;
  readonly onRemove: () => void;
}) {
  const { context, n, check, onChange } = props;
  const t = createTranslator(context.locale);
  const id = `question-${String(n)}`;
  // Always four boxes, so there is room for another choice; blank ones are left out.
  const options = Array.from(
    { length: Math.max(4, check.options.length) },
    (_, i) => check.options[i] ?? '',
  );
  return (
    <fieldset className="card stack course-part">
      <legend>{t('courses.question', { n: n + 1 })}</legend>
      {props.error === null ? null : (
        <p role="alert" className="alert">
          {props.error}
        </p>
      )}
      <div className="field">
        <label htmlFor={`${id}-prompt`}>{t('courses.prompt')}</label>
        <input
          id={`${id}-prompt`}
          value={check.prompt}
          onChange={(event) => {
            const { value } = event.target;
            onChange((now) => ({ ...now, prompt: value }));
          }}
        />
      </div>
      <div className="course-options">
        {options.map((option, i) => (
          <div key={i} className="course-option">
            <input
              type="radio"
              name={`${id}-right`}
              checked={check.answer === i}
              aria-label={t('courses.isRight', { n: i + 1 })}
              onChange={() => {
                onChange((now) => ({ ...now, answer: i }));
              }}
            />
            <input
              aria-label={t('courses.answer', { n: i + 1 })}
              placeholder={t('courses.answer', { n: i + 1 })}
              value={option}
              onChange={(event) => {
                const { value } = event.target;
                onChange((now) => ({
                  ...now,
                  options: options.map((one, at) => (at === i ? value : one)),
                }));
              }}
            />
            {check.answer === i ? <span className="chip">{t('courses.right')}</span> : null}
          </div>
        ))}
      </div>
      {check.picture === null ? null : (
        <PictureEditor
          context={context}
          picture={check.picture}
          onChange={(change) => {
            onChange((now) =>
              now.picture === null ? now : { ...now, picture: change(now.picture) },
            );
          }}
        />
      )}
      <div className="button-row">
        {check.picture === null ? (
          <button
            type="button"
            className="button secondary small"
            onClick={() => {
              const diagram = diagramFromText({ ...newDiagramText('fraction'), lines: '1/2' });
              onChange((now) => ({ ...now, picture: newPicture({ kind: 'diagram', diagram }) }));
            }}
          >
            {t('courses.questionPicture')}
          </button>
        ) : (
          <button
            type="button"
            className="button secondary small"
            onClick={() => {
              onChange((now) => ({ ...now, picture: null }));
            }}
          >
            {t('games.pictureRemove')}
          </button>
        )}
        <button type="button" className="button quiet small" onClick={props.onRemove}>
          {t('courses.removeQuestion', { n: n + 1 })}
        </button>
      </div>
    </fieldset>
  );
}

const moved = <T,>(items: readonly T[], from: number, to: number): readonly T[] => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
};

/**
 * The lesson as its teacher writes it: the words, the pictures between them, what students open
 * from it and the practice questions. Two ways to save: keep working, or say it is ready.
 */
export function LessonEditor(props: {
  readonly context: PictureContext;
  readonly initial: LessonContent;
  readonly ready: boolean;
  readonly materials: readonly EditorMaterial[];
  readonly standards: StandardsOptions;
}) {
  const { context, materials } = props;
  const { locale, courseId, lessonId } = context;
  const t = createTranslator(locale);
  const [content, setContent] = useState(props.initial);
  const [kept, setKept] = useState(props.initial);
  const [ready, setReady] = useState(props.ready);
  const [state, setState] = useState<LessonSaveState>({});
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState('');
  const [uploading, setUploading] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const changed = JSON.stringify(content) !== JSON.stringify(kept);

  // Leaving with changes that are not saved asks first.
  useEffect(() => {
    if (!changed) return;
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', ask);
    return () => {
      window.removeEventListener('beforeunload', ask);
    };
  }, [changed]);

  const set = (patch: Partial<LessonContent>) => {
    setContent((now) => ({ ...now, ...patch }));
  };
  const changePart = (id: string, change: (part: LessonPart) => LessonPart) => {
    setContent((now) => ({
      ...now,
      parts: now.parts.map((part) => (part.id === id ? change(part) : part)),
    }));
  };
  const changeCheck = (at: number, change: (check: CourseCheck) => CourseCheck) => {
    setContent((now) => ({
      ...now,
      checks: now.checks.map((check, i) => (i === at ? change(check) : check)),
    }));
  };
  const addPicture = (figure: CoursePicture['figure']) => {
    setContent((now) => ({
      ...now,
      parts: [...now.parts, { id: newId(), kind: 'picture', picture: newPicture(figure) }],
    }));
  };

  const save = (nextReady: boolean | null) => {
    const sent = content;
    startTransition(async () => {
      const saved = await saveLessonAction(locale, courseId, lessonId, sent, nextReady);
      setState(saved);
      if (saved.saved === undefined) {
        top.current?.scrollIntoView({ block: 'start' });
        return;
      }
      setKept(sent);
      setReady(saved.saved === 'ready');
    });
  };

  const { error } = state;
  const errorAt = (kind: 'part' | 'question', index: number): string | null =>
    error?.place.kind === kind && error.place.index === index ? error.message : null;
  const errorPlace =
    error === undefined
      ? null
      : error.place.kind === 'field'
        ? error.place.field === 'title'
          ? t('courses.lessonTitle')
          : error.place.field === 'minutes'
            ? t('courses.minutes')
            : null
        : error.place.kind === 'question'
          ? t('courses.question', { n: error.place.index + 1 })
          : t(
              content.parts[error.place.index]?.kind === 'picture'
                ? 'courses.picture'
                : 'courses.text',
              { n: error.place.index + 1 },
            );
  const titleOf = (item: CourseItem) =>
    materials.find((material) => material.kind === item.kind && material.id === item.id)?.title ??
    '';
  const toAdd = materials.filter(
    (material) =>
      !content.items.some((item) => item.kind === material.kind && item.id === material.id),
  );

  return (
    <form
      className="stack lesson-editor"
      aria-label={t('courses.editor')}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(null);
      }}
    >
      <div ref={top} className="scroll-target">
        {error === undefined ? null : (
          <p role="alert" className="alert">
            {errorPlace === null ? error.message : `${errorPlace}: ${error.message}`}
          </p>
        )}
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="lesson-title">{t('courses.lessonTitle')}</label>
          <input
            id="lesson-title"
            value={content.title}
            onChange={(event) => {
              set({ title: event.target.value });
            }}
          />
        </div>
        <div className="field narrow">
          <label htmlFor="lesson-minutes">{t('courses.minutes')}</label>
          <input
            id="lesson-minutes"
            type="number"
            min={courseLimits.minutes.min}
            max={courseLimits.minutes.max}
            value={Number.isNaN(content.minutes) ? '' : content.minutes}
            onChange={(event) => {
              set({ minutes: event.target.valueAsNumber });
            }}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="lesson-objective">{t('courses.objective')}</label>
        <input
          id="lesson-objective"
          value={content.objective ?? ''}
          onChange={(event) => {
            set({ objective: event.target.value || null });
          }}
        />
      </div>
      <Standards
        locale={locale}
        options={props.standards}
        codes={content.standards}
        onCodes={(standards) => {
          set({ standards });
        }}
      />

      <h2>{t('courses.reading')}</h2>
      {content.parts.length === 0 ? <p className="muted">{t('courses.readingEmpty')}</p> : null}
      {content.parts.map((part, i) => {
        const name = t(part.kind === 'text' ? 'courses.text' : 'courses.picture', { n: i + 1 });
        const partError = errorAt('part', i);
        return (
          <fieldset key={part.id} className="card stack course-part">
            <legend>{name}</legend>
            <div className="part-tools">
              <button
                type="button"
                className="icon-button"
                aria-label={t('courses.partUp', { n: i + 1 })}
                disabled={i === 0}
                onClick={() => {
                  set({ parts: moved(content.parts, i, i - 1) });
                }}
              >
                ↑
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={t('courses.partDown', { n: i + 1 })}
                disabled={i === content.parts.length - 1}
                onClick={() => {
                  set({ parts: moved(content.parts, i, i + 1) });
                }}
              >
                ↓
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={t('courses.partRemove', { n: i + 1 })}
                onClick={() => {
                  set({ parts: content.parts.filter((one) => one.id !== part.id) });
                }}
              >
                ×
              </button>
            </div>
            {partError === null ? null : (
              <p role="alert" className="alert">
                {partError}
              </p>
            )}
            {part.kind === 'text' ? (
              <TextPart
                name={`part-${part.id}`}
                label={name}
                text={part.text}
                boldLabel={t('courses.bold')}
                onText={(text) => {
                  changePart(part.id, (now) => (now.kind === 'text' ? { ...now, text } : now));
                }}
              />
            ) : (
              <PictureEditor
                context={context}
                picture={part.picture}
                onChange={(change) => {
                  changePart(part.id, (now) =>
                    now.kind === 'picture' ? { ...now, picture: change(now.picture) } : now,
                  );
                }}
              />
            )}
          </fieldset>
        );
      })}
      {content.parts.length >= courseLimits.parts ? null : (
        <div className="stack">
          <div className="button-row">
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                set({ parts: [...content.parts, { id: newId(), kind: 'text', text: '' }] });
              }}
            >
              {t('courses.addText')}
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                addPicture({
                  kind: 'diagram',
                  diagram: diagramFromText({ ...newDiagramText('fraction'), lines: '1/2' }),
                });
              }}
            >
              {t('courses.addDiagram')}
            </button>
            <button
              type="button"
              className="button secondary"
              aria-expanded={uploading}
              onClick={() => {
                setUploading(!uploading);
              }}
            >
              {t('courses.addUpload')}
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                addPicture({ kind: 'wanted', scene: '' });
              }}
            >
              {t('courses.addIllustration')}
            </button>
          </div>
          {uploading ? (
            <UploadPicture
              locale={locale}
              label={t('courses.addUpload')}
              onUploaded={(fileId) => {
                setUploading(false);
                addPicture({ kind: 'image', fileId, madeBy: 'teacher' });
              }}
            />
          ) : null}
        </div>
      )}

      <h2>{t('courses.materials')}</h2>
      {materials.length === 0 ? (
        <p className="muted">{t('courses.materialsNone')}</p>
      ) : (
        <>
          <p className="hint">{t('courses.materialsHint')}</p>
          {content.items.length === 0 ? null : (
            <ul className="course-items" aria-label={t('courses.materials')}>
              {content.items.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <span className="chip">{t(`courses.kind_${item.kind}`)}</span>
                  <span className="course-item-title">{titleOf(item)}</span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t('courses.removeMaterial', { title: titleOf(item) })}
                    onClick={() => {
                      set({ items: content.items.filter((one) => one !== item) });
                    }}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {toAdd.length === 0 ? null : (
            <div className="title-form">
              <div className="field">
                <label htmlFor="lesson-material">{t('courses.material')}</label>
                <select
                  id="lesson-material"
                  value={picked}
                  onChange={(event) => {
                    setPicked(event.target.value);
                  }}
                >
                  <option value="">{t('courses.materialPick')}</option>
                  {(['presentation', 'assignment', 'game'] as const).map((kind) => {
                    const ofKind = toAdd.filter((material) => material.kind === kind);
                    return ofKind.length === 0 ? null : (
                      <optgroup key={kind} label={t(`courses.kind_${kind}`)}>
                        {ofKind.map((material) => (
                          <option key={material.id} value={`${kind}:${material.id}`}>
                            {material.className === null
                              ? material.title
                              : `${material.title} (${t('courses.onlyClass', { name: material.className })})`}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
              <button
                type="button"
                className="button secondary"
                disabled={picked === ''}
                onClick={() => {
                  const material = toAdd.find((one) => `${one.kind}:${one.id}` === picked);
                  setPicked('');
                  if (material === undefined) return;
                  const item = { kind: material.kind, id: material.id } as CourseItem;
                  set({ items: [...content.items, item] });
                }}
              >
                {t('courses.addMaterial')}
              </button>
            </div>
          )}
        </>
      )}

      <h2>{t('courses.questions')}</h2>
      <p className="hint">{t('courses.questionsHint')}</p>
      {content.checks.map((check, i) => (
        <Question
          key={i}
          context={context}
          n={i}
          check={check}
          error={errorAt('question', i)}
          onChange={(change) => {
            changeCheck(i, change);
          }}
          onRemove={() => {
            set({ checks: content.checks.filter((_, at) => at !== i) });
          }}
        />
      ))}
      {content.checks.length >= courseLimits.checks ? null : (
        <div>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              const check = { prompt: '', options: ['', '', '', ''], answer: 0, picture: null };
              set({ checks: [...content.checks, check] });
            }}
          >
            {t('courses.addQuestion')}
          </button>
        </div>
      )}

      <div className="save-bar">
        <p role="status">
          {changed
            ? t('courses.unsaved')
            : state.saved === undefined
              ? null
              : t(state.saved === 'ready' ? 'courses.readyNow' : 'courses.draftNow')}
        </p>
        <div className="button-row">
          {ready ? (
            <button
              type="button"
              className="button quiet"
              disabled={pending}
              onClick={() => {
                save(false);
              }}
            >
              {t('courses.takeBack')}
            </button>
          ) : (
            <button
              type="button"
              className="button accent"
              disabled={pending}
              onClick={() => {
                save(true);
              }}
            >
              {t('courses.saveReady')}
            </button>
          )}
          <button
            type="submit"
            className={ready ? 'button' : 'button secondary'}
            disabled={pending}
          >
            {t('courses.saveLesson')}
          </button>
        </div>
      </div>
    </form>
  );
}
