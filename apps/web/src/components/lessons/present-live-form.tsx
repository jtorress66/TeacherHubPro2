'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { startLessonAction } from '../../app/_lib/lesson-actions.ts';
import type { LiveFormState } from '../../app/_lib/live-actions.ts';
import { FormAlert, Submit } from '../forms.tsx';
import { Hidden, Select, type Option } from '../form-fields.tsx';
import { prefill } from '../../server/form-values.ts';

const initial: LiveFormState = {};

/** Presents the slides live to one of the teacher's classes: students answer on their devices. */
export function PresentLiveForm(props: {
  readonly locale: Locale;
  readonly presentationId: string;
  readonly classes: readonly Option[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(startLessonAction, initial);
  const errors = state.errors;
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('lessons.presentLive')}
      key={sent.key}
    >
      <Hidden values={{ locale: props.locale, presentationId: props.presentationId }} />
      <FormAlert message={errors?.form ?? errors?.slides ?? errors?.presentationId} />
      <Select
        id="lesson-class"
        name="classId"
        label={t('live.class')}
        options={props.classes}
        defaultValue={sent.text('classId', props.classes[0]?.id)}
        error={errors?.classId}
      />
      <Submit label={t('lessons.presentLive')} />
    </form>
  );
}
