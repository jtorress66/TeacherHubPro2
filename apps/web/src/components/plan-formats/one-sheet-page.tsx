'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { sheetScale } from './fit-to-sheet.ts';

/** A letter sheet inside the classic plan's margins (globals.css), less a hair for rounding. */
const sheetHeight = 10.55 * 96;

/**
 * A printed page that keeps to one sheet when it can: its text and spacing get a little smaller,
 * on screen as on paper. With too much for that, it stays full size and goes on to the next sheet
 * (`cp-continues`). It is measured as it prints (`cp-measuring`), whatever the window's size.
 */
export function OneSheetPage(props: { readonly label: string; readonly children: ReactNode }) {
  const page = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = page.current;
    if (section === null) return;
    const heightAt = (scale: number) => {
      section.style.setProperty('--cp-fit', String(scale));
      return section.offsetHeight;
    };
    section.classList.add('cp-measuring');
    const scale = sheetScale(heightAt, sheetHeight);
    section.style.setProperty('--cp-fit', String(scale ?? 1));
    section.classList.remove('cp-measuring');
    section.classList.toggle('cp-continues', scale === null);
  });
  return (
    <section ref={page} className="cp-page" aria-label={props.label}>
      {props.children}
    </section>
  );
}
