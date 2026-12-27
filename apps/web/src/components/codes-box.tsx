'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { typedCodes } from './codes-picker.tsx';

/** What codes say, once asked for; null for a code no official list has. */
const known = new Map<string, string | null>();

/** Waits until the teacher stops typing before asking about new codes. */
const typingPause = 400;

async function askAbout(codes: readonly string[]): Promise<void> {
  const query = new URLSearchParams({ codes: codes.join(',') });
  const response = await fetch(`/api/standards/describe?${query.toString()}`);
  if (!response.ok) return;
  const described = (await response.json()) as Record<string, string>;
  for (const code of codes) known.set(code, described[code] ?? null);
}

/** The official description of each code: those sent with the page, and new ones as they come. */
function useDescriptions(
  codes: readonly string[],
  described: Readonly<Record<string, string>>,
): (code: string) => string | null {
  const [, refresh] = useState(0);
  const missing = codes
    .filter((code) => described[code] === undefined && !known.has(code) && code.length <= 40)
    .join(',');
  useEffect(() => {
    if (missing === '') return;
    let current = true;
    const timer = setTimeout(() => {
      askAbout(missing.split(',')).then(
        () => {
          if (current) refresh((n) => n + 1);
        },
        // Without a connection the codes still show and save; only their descriptions are missing.
        () => undefined,
      );
    }, typingPause);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [missing]);
  return (code) => described[code] ?? known.get(code) ?? null;
}

/** The code box itself; not the picker's search or ticks. */
const codeBox = (target: EventTarget): HTMLInputElement | HTMLTextAreaElement | null =>
  (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
  target.name !== '' &&
  target.closest('dialog') === null
    ? target
    : null;

/** A box of standards codes with its "Choose codes" button, and below it what each code says. */
export function CodesBox(props: {
  readonly initial: readonly string[];
  readonly described: Readonly<Record<string, string>>;
  readonly hidden?: boolean;
  readonly onCodes: (codes: readonly string[]) => void;
  /**
   * Hears what the box's codes say, when the page opens and as they change; `changed` once the
   * teacher has changed them. Keep the function the same between renders.
   */
  readonly onTexts?:
    ((box: string, texts: readonly string[], changed: boolean) => void) | undefined;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const [codes, setCodes] = useState(props.initial);
  const [changed, setChanged] = useState(false);
  const boxId = useId();
  const describe = useDescriptions(codes, props.described);
  const official = [...new Set(codes)].flatMap((code) => {
    const description = describe(code);
    return description === null ? [] : [{ code, description }];
  });
  const { onTexts } = props;
  // One string, so the effect below runs only when the words change.
  const texts = official.map((o) => o.description.replace(/\s+/gu, ' ').trim()).join('\n');
  useEffect(() => {
    onTexts?.(boxId, texts === '' ? [] : texts.split('\n'), changed);
  }, [onTexts, boxId, texts, changed]);
  return (
    <div
      className="codes-box"
      hidden={props.hidden}
      onInput={(event) => {
        const box = codeBox(event.target);
        if (box === null) return;
        const now = typedCodes(box);
        setCodes(now);
        setChanged(true);
        props.onCodes(now);
      }}
      // On leaving the box, it shows the codes as they are saved: no space inside a code.
      onBlur={(event) => {
        const box = codeBox(event.target);
        if (box === null) return;
        const tidy = typedCodes(box).join(box instanceof HTMLTextAreaElement ? '\n' : ', ');
        if (box.value !== tidy) box.value = tidy;
      }}
    >
      <div className={props.className ?? 'pr-category'}>{props.children}</div>
      {official.length === 0 ? null : (
        <ul className="code-notes">
          {official.map(({ code, description }) => (
            <li key={code}>
              <strong>{code}</strong> {description}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
