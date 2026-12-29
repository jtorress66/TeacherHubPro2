'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { maxPictureBytes, type CoursePicture } from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { diagramFromText, newDiagramText } from '../../server/diagram-text.ts';
import { pictureAccept } from '../../server/picture-size.ts';
import { shrinkPicture } from '../shrink-picture.ts';
import { teacherPictureBase } from './picture-base.ts';

export const newId = (): string => crypto.randomUUID();

const newPicture = (figure: CoursePicture['figure']): CoursePicture => ({
  id: newId(),
  figure,
  alt: '',
  caption: null,
  credit: null,
});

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

/**
 * "Upload my own": one press opens the files of the computer or phone. Big photos are made
 * smaller before they are sent.
 */
export function UploadButton(props: {
  readonly locale: Locale;
  readonly className: string;
  /** A line under the name, on the bigger choices. */
  readonly hint?: string;
  readonly onUploaded: (fileId: string) => void;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [state, setState] = useState<'idle' | 'sending' | MessageKey>('idle');
  const isSending = state === 'sending';
  return (
    <div className="upload-choice">
      <label className={`upload-button ${props.className}`} htmlFor={id}>
        <strong>{t('courses.choiceUpload')}</strong>
        {props.hint === undefined ? null : <span>{props.hint}</span>}
      </label>
      <input
        id={id}
        type="file"
        accept={pictureAccept}
        disabled={isSending}
        aria-label={t('courses.choiceUpload')}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file === undefined) return;
          setState('sending');
          void upload(file).then((sent) => {
            setState('error' in sent ? sent.error : 'idle');
            if ('fileId' in sent) props.onUploaded(sent.fileId);
          });
        }}
      />
      {isSending ? <p role="status">{t('courses.uploading')}</p> : null}
      {state === 'idle' || isSending ? null : (
        <p role="alert" className="field-error">
          {t(state)}
        </p>
      )}
    </div>
  );
}

/** "Add a picture": one button, then three clear ways to get one. */
export function AddPicture(props: {
  readonly locale: Locale;
  readonly label: string;
  readonly className: string;
  readonly onAdd: (picture: CoursePicture) => void;
}) {
  const t = createTranslator(props.locale);
  const id = useId();
  const [open, setOpen] = useState(false);
  const choices = useRef<HTMLDivElement>(null);
  // Never behind the bar that stays at the bottom of the page.
  useEffect(() => {
    if (open) choices.current?.scrollIntoView({ block: 'center' });
  }, [open]);
  const add = (figure: CoursePicture['figure']) => {
    setOpen(false);
    props.onAdd(newPicture(figure));
  };
  return (
    <div className="add-picture">
      <button
        type="button"
        className={props.className}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen(!open);
        }}
      >
        {props.label}
      </button>
      <div ref={choices} id={id} hidden={!open} className="picture-choices">
        <button
          type="button"
          className="picture-choice"
          onClick={() => {
            add({ kind: 'wanted', scene: '' });
          }}
        >
          <strong>{t('courses.choiceAi')}</strong>
          <span>{t('courses.choiceAiHint')}</span>
        </button>
        <button
          type="button"
          className="picture-choice"
          onClick={() => {
            const diagram = diagramFromText({ ...newDiagramText('fraction'), lines: '1/2' });
            add({ kind: 'diagram', diagram });
          }}
        >
          <strong>{t('courses.choiceDiagram')}</strong>
          <span>{t('courses.choiceDiagramHint')}</span>
        </button>
        <UploadButton
          locale={props.locale}
          className="picture-choice"
          hint={t('courses.choiceUploadHint')}
          onUploaded={(fileId) => {
            add({ kind: 'image', fileId, madeBy: 'teacher' });
          }}
        />
      </div>
    </div>
  );
}
