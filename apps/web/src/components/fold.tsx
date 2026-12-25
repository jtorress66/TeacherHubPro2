'use client';

import { useState, type ReactNode } from 'react';

/**
 * A section that opens with one tap. `startOpen` only decides how it starts: what the teacher
 * opened stays open while the page's own content changes around it.
 */
export function Fold(props: {
  readonly id?: string;
  readonly title: string;
  readonly startOpen?: boolean;
  readonly children: ReactNode;
}) {
  const [startOpen] = useState(props.startOpen ?? false);
  return (
    <details id={props.id} className="card fold" open={startOpen}>
      <summary>{props.title}</summary>
      <div className="fold-body stack">{props.children}</div>
    </details>
  );
}
