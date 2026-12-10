'use client';

import { useEffect } from 'react';
import { restoreMotionChoice, setMotionPaused, useMotionPaused } from './motion.ts';

/** The home page's "Pause animations" button (WCAG 2.2.2); it becomes "Play animations". */
export function MotionToggle(props: { readonly pause: string; readonly play: string }) {
  const paused = useMotionPaused();
  useEffect(() => {
    restoreMotionChoice();
  }, []);
  return (
    <button
      type="button"
      className="button ghost motion-toggle"
      onClick={() => {
        setMotionPaused(!paused);
      }}
    >
      <span aria-hidden="true">{paused ? '▶' : '❚❚'}</span> {paused ? props.play : props.pause}
    </button>
  );
}
