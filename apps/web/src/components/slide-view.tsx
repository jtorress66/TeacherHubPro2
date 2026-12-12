'use client';

import { useLayoutEffect, useRef } from 'react';
import type { PresentationTheme, Slide, SlideActivity } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { activityChoices, fitScale, slideLook } from '../server/slide-view.ts';

/** Shrinks the slide's text just enough to fit its card, again whenever the card is resized. */
function useFitText(slide: Slide) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = frame.current?.firstElementChild;
    if (!(card instanceof HTMLElement) || frame.current === null) return;
    const fit = () => {
      const scale = fitScale((k) => {
        card.style.setProperty('--fit', String(k));
        return (
          card.scrollHeight <= card.clientHeight + 1 && card.scrollWidth <= card.clientWidth + 1
        );
      });
      card.style.setProperty('--fit', String(scale));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame.current);
    return () => {
      observer.disconnect();
    };
  }, [slide]);
  return frame;
}

/** A slide's activity as the class sees it: the kind, the question and the choices (no answer). */
function ActivityCard(props: { readonly locale: Locale; readonly activity: SlideActivity }) {
  const t = createTranslator(props.locale);
  const choices = activityChoices(props.activity);
  return (
    <div className="slide-activity-card">
      <p className="slide-activity-kind" lang={props.locale}>
        {t(`presentations.activity_${props.activity.kind}`)}
      </p>
      <p className="slide-activity-prompt">{props.activity.prompt}</p>
      {choices.length === 0 ? null : (
        <ul className="slide-activity-choices">
          {choices.map((choice, index) => (
            <li key={index}>{choice}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One slide as students see it; the same view serves the editor preview, present mode and print. */
export function SlideView(props: {
  /** The page's language, for the activity's label. */
  readonly locale: Locale;
  readonly slide: Slide;
  readonly theme: PresentationTheme;
  readonly animate?: boolean;
  /** The slide's language when AI wrote it in another one than the page's (WCAG 3.1.2). */
  readonly lang?: string | null | undefined;
}) {
  const { slide, theme } = props;
  const look = slideLook(slide.layout);
  const half = Math.ceil(slide.bullets.length / 2);
  const columns =
    look.columns === 2
      ? [slide.bullets.slice(0, half), slide.bullets.slice(half)]
      : [slide.bullets];
  const picture =
    slide.emoji === '' ? null : (
      <span className="slide-emoji" aria-hidden="true">
        {slide.emoji}
      </span>
    );
  const transition = props.animate === true ? ` transition-${slide.transition}` : '';
  const frame = useFitText(slide);
  return (
    <div className="slide-frame" ref={frame} lang={props.lang ?? undefined}>
      <div className={`${look.className} theme-${theme}${transition}`}>
        {look.picture === 'top' ? picture : null}
        <div className={`slide-body picture-${look.picture}`}>
          {look.picture === 'start' ? picture : null}
          <div className="slide-text">
            {slide.title === '' ? null : <h2 className="slide-title">{slide.title}</h2>}
            {slide.subtitle === null ? null : <p className="slide-subtitle">{slide.subtitle}</p>}
            {slide.content === null ? null : look.quote ? (
              <blockquote className="slide-quote">{slide.content}</blockquote>
            ) : (
              <p className="slide-content">{slide.content}</p>
            )}
            {slide.bullets.length === 0 ? null : (
              <div className={`slide-columns columns-${String(look.columns)}`}>
                {columns.map((points, index) => (
                  <ul key={index}>
                    {points.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                ))}
              </div>
            )}
            {slide.activity === null ? null : (
              <ActivityCard locale={props.locale} activity={slide.activity} />
            )}
          </div>
          {look.picture === 'end' ? picture : null}
        </div>
      </div>
    </div>
  );
}
