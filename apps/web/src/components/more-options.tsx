'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { hasErrorIn } from '../server/form-errors.ts';

/** A field's name without its note: "Title (optional)" is "Title" in a list of names. */
const withoutNote = (name: string) => name.replace(/\s*[(（][^)）]*[)）]/gu, '');

/**
 * The rest of a form, one tap away, so what is needed to start stands alone. It names what is
 * inside, starts open when something in it is already filled in, and opens by itself when a
 * refused form has a mistake in it: nothing the teacher needs to see is ever hidden.
 */
export function MoreOptions(props: {
  readonly locale: Locale;
  /** The names of the fields inside, as they read on screen. */
  readonly contains: readonly string[];
  readonly title?: string;
  readonly startOpen?: boolean;
  /** Opens it when it turns true: something inside was just filled in for the teacher. */
  readonly filled?: boolean;
  readonly errors?: Readonly<Record<string, string | undefined>> | undefined;
  /** The fields inside whose mistakes open it. */
  readonly fields?: readonly string[];
  readonly children: ReactNode;
}) {
  const t = createTranslator(props.locale);
  const { errors, fields = [] } = props;
  const mistaken = hasErrorIn(errors, fields);
  const [startOpen] = useState(props.startOpen === true || mistaken);
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (mistaken && details.current !== null) details.current.open = true;
  }, [mistaken, errors]);
  const { filled } = props;
  useEffect(() => {
    if (filled === true && details.current !== null) details.current.open = true;
  }, [filled]);
  return (
    <details ref={details} className="more-options" open={startOpen}>
      <summary>
        <span className="more-title">{props.title ?? t('nextStep.moreOptions')}</span>{' '}
        <span className="more-contains">{props.contains.map(withoutNote).join(' · ')}</span>
      </summary>
      <div className="stack more-body">{props.children}</div>
    </details>
  );
}
