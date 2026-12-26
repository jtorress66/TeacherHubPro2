'use client';

import { useCallback, useRef, useState } from 'react';
import { withCodeTexts } from './expectations-text.ts';

/**
 * Keeps a week's Expectations box in step with its chosen codes: what each code says, without the
 * code. Opening a saved plan or an AI draft changes nothing; choosing or removing a code does.
 */
export function useCodeExpectations(boxId: string) {
  const [filled, setFilled] = useState(false);
  const textsOf = useRef(new Map<string, readonly string[]>());
  const before = useRef<readonly string[]>([]);
  const onTexts = useCallback(
    (codesBox: string, texts: readonly string[], changed: boolean) => {
      const box = document.getElementById(boxId);
      if (!(box instanceof HTMLTextAreaElement)) return;
      textsOf.current.set(codesBox, texts);
      if (!changed) {
        // What the saved plan already says of its codes leaves with them; the rest is still to add.
        const lines = new Set(box.value.split('\n').map((line) => line.trim()));
        before.current = [...before.current, ...texts.filter((text) => lines.has(text))];
        return;
      }
      const now = [...textsOf.current.values()].flat();
      const text = withCodeTexts(box.value, before.current, now);
      before.current = now;
      if (text === box.value) return;
      box.value = text;
      if (now.length > 0) setFilled(true);
    },
    [boxId],
  );
  return { filled, onTexts };
}
