'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@thp/i18n';

const formatIn = (iso: string, locale: Locale, timeZone: string | undefined): string => {
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(iso));
  } catch {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(iso),
    );
  }
};

/**
 * A date and time shown in the reader's own time zone: first in the zone the server knows (so the
 * page reads right before scripts run), then in the browser's.
 */
export function LocalTime(props: {
  readonly iso: string;
  readonly locale: Locale;
  readonly timeZone: string;
}) {
  const [text, setText] = useState(() => formatIn(props.iso, props.locale, props.timeZone));
  useEffect(() => {
    setText(formatIn(props.iso, props.locale, undefined));
  }, [props.iso, props.locale]);
  return <time dateTime={props.iso}>{text}</time>;
}
