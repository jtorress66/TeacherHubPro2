'use client';

import { useRef, useState, type KeyboardEvent, type ClipboardEvent } from 'react';
import { markBold, type BoldPart } from '@thp/domain';
import { BoldText } from './bold-text.tsx';

const isBold = (node: Node): boolean => node.nodeName === 'STRONG' || node.nodeName === 'B';

/** What the box holds, as plain and bold parts; each browser marks new lines its own way. */
function partsOf(node: Node, bold = false): BoldPart[] {
  return [...node.childNodes].flatMap((child, i): BoldPart[] => {
    if (child.nodeType === Node.TEXT_NODE) return [{ text: child.textContent ?? '', bold }];
    if (child.nodeName === 'BR') return [{ text: '\n', bold: false }];
    const inner = partsOf(child, bold || isBold(child));
    const newLine = (child.nodeName === 'DIV' || child.nodeName === 'P') && i > 0;
    return newLine ? [{ text: '\n', bold: false }, ...inner] : inner;
  });
}

/** The selection, when it is inside the box. */
function selectionIn(box: HTMLElement): Range | null {
  const selection = window.getSelection();
  if (selection === null || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return box.contains(range.commonAncestorContainer) ? range : null;
}

/** Makes the selected words bold, or plain again when they are bold already. */
function toggleBold(box: HTMLElement): void {
  const range = selectionIn(box);
  if (range === null) return;
  const from = range.startContainer;
  const around = (from instanceof Element ? from : from.parentElement)?.closest('strong, b');
  if (around && box.contains(around)) {
    around.replaceWith(...around.childNodes);
    return;
  }
  const words = range.toString();
  if (words.trim() === '') return;
  const strong = document.createElement('strong');
  strong.textContent = words;
  range.deleteContents();
  range.insertNode(strong);
}

/**
 * A text box that shows bold words in bold, as students see them, never their marks. It sends the
 * marked text under `name`. With `boldLabel` it has a button; Ctrl+B works in every box.
 */
export function BoldField(props: {
  readonly name: string;
  readonly label: string;
  readonly text: string;
  readonly multiline?: boolean;
  readonly boldLabel?: string;
  /** Hears the text as it changes. */
  readonly onText?: (text: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(props.text);
  const save = () => {
    if (box.current === null) return;
    const now = markBold(partsOf(box.current)).trim();
    setText(now);
    props.onText?.(now);
  };
  const bold = () => {
    if (box.current === null) return;
    toggleBold(box.current);
    save();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      bold();
    } else if (event.key === 'Enter' && props.multiline !== true) event.preventDefault();
  };
  // Only the words: another page's sizes and colors would not reach the students.
  const onPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    const range = box.current === null ? null : selectionIn(box.current);
    if (range === null) return;
    const words = event.clipboardData.getData('text/plain').replace(/\r\n?/gu, '\n');
    range.deleteContents();
    range.insertNode(
      document.createTextNode(props.multiline === true ? words : words.replace(/\n+/gu, ' ')),
    );
    range.collapse(false);
    save();
  };
  return (
    <div className="bold-field">
      <input type="hidden" name={props.name} value={text} />
      <div
        ref={box}
        className="bold-field-box"
        role="textbox"
        tabIndex={0}
        aria-label={props.label}
        aria-multiline={props.multiline === true}
        contentEditable
        suppressContentEditableWarning
        onInput={save}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
      >
        <BoldText text={props.text} />
      </div>
      {props.boldLabel === undefined ? null : (
        <button
          type="button"
          className="button secondary small bold-field-button"
          onMouseDown={(event) => {
            // Keeps the words selected.
            event.preventDefault();
          }}
          onClick={bold}
        >
          <strong aria-hidden="true">B</strong> {props.boldLabel}
        </button>
      )}
    </div>
  );
}
