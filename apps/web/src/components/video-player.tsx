'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import {
  chapterAt,
  clock,
  keyAction,
  nextSpeed,
  playedPercent,
  seekTo,
  type VideoChapter,
} from './video-player-logic.ts';

// Line icons on a 24×24 grid; every button keeps a text label, so they are hidden from readers.
const icons = {
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M7 4h3.5v16H7zM13.5 4H17v16h-3.5z',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  muted: 'M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5M22 9.5l-5 5',
  captions: '',
  speed: 'M4.2 17a8.5 8.5 0 1 1 15.6 0M12 13l4-4.5',
  pip: 'M3 5h18v12H3zM12 11h7v6h-7z',
  fullscreen: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  exitFullscreen: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
} as const;

function Icon({ name }: { readonly name: keyof typeof icons }) {
  return (
    <svg
      className="vp-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill={name === 'play' || name === 'pause' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'play' || name === 'pause' ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'captions' ? (
        <>
          <rect x="1.5" y="4.5" width="21" height="15" rx="3.5" />
          <text
            x="12"
            y="15.6"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="currentColor"
            stroke="none"
          >
            CC
          </text>
        </>
      ) : (
        <path d={icons[name]} />
      )}
    </svg>
  );
}

/**
 * The demo videos' own player: a big play button over the poster, then a control bar (position,
 * play, sound, time, captions, speed, picture in picture, full screen) and captions in a box.
 * Nothing downloads before play and it never plays by itself. Keyboard: Space or K, the arrows,
 * M, C and F, while the player has focus. A long video lists its chapters below; choosing one plays
 * it from there.
 */
export function VideoPlayer(props: {
  readonly locale: Locale;
  readonly src: string;
  readonly captions: string;
  readonly poster: string;
  readonly label: string;
  readonly fallback: string;
  readonly chapters: readonly VideoChapter[];
}) {
  const t = createTranslator(props.locale);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const keysId = useId();
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(Number.NaN);
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [cue, setCue] = useState('');
  const [full, setFull] = useState(false);
  const [pipAllowed, setPipAllowed] = useState(false);

  // Captions are drawn by the player (in a box), so the browser's own stay hidden.
  useEffect(() => {
    const track = video.current?.textTracks[0];
    if (track === undefined) return undefined;
    track.mode = captionsOn ? 'hidden' : 'disabled';
    const show = () => {
      const active = track.activeCues?.[0];
      setCue(active instanceof VTTCue ? active.text : '');
    };
    show();
    track.addEventListener('cuechange', show);
    return () => {
      track.removeEventListener('cuechange', show);
    };
  }, [captionsOn]);

  useEffect(() => {
    setPipAllowed(document.pictureInPictureEnabled);
    const change = () => {
      setFull(document.fullscreenElement === frame.current);
    };
    document.addEventListener('fullscreenchange', change);
    return () => {
      document.removeEventListener('fullscreenchange', change);
    };
  }, []);

  const toggle = () => {
    const v = video.current;
    if (v === null) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  const jump = (delta: number) => {
    const v = video.current;
    if (v !== null) v.currentTime = seekTo(v.currentTime, delta, v.duration);
  };
  const openChapter = (chapter: VideoChapter) => {
    const v = video.current;
    if (v === null) return;
    v.currentTime = chapter.start;
    setTime(chapter.start);
    void v.play();
    frame.current?.scrollIntoView({ block: 'nearest' });
  };
  const toggleMute = () => {
    const v = video.current;
    if (v === null) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };
  const changeSpeed = () => {
    const v = video.current;
    if (v === null) return;
    v.playbackRate = nextSpeed(v.playbackRate);
    setSpeed(v.playbackRate);
  };
  const toggleFull = () => {
    if (document.fullscreenElement === null) void frame.current?.requestFullscreen();
    else void document.exitFullscreen();
  };
  const pictureInPicture = () => {
    if (document.pictureInPictureElement === null) void video.current?.requestPictureInPicture();
    else void document.exitPictureInPicture();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = keyAction(event.key);
    if (action === null || event.altKey || event.ctrlKey || event.metaKey) return;
    // A button keeps Space for itself, and the position slider keeps its arrows.
    const target = event.target as HTMLElement;
    if (event.key === ' ' && target.tagName === 'BUTTON') return;
    if (target.tagName === 'INPUT' && (action === 'back' || action === 'forward')) return;
    event.preventDefault();
    const run = {
      toggle,
      back: () => {
        jump(-5);
      },
      forward: () => {
        jump(5);
      },
      mute: toggleMute,
      captions: () => {
        setCaptionsOn((on) => !on);
      },
      fullscreen: toggleFull,
    }[action];
    run();
  };

  const percent = playedPercent(time, duration);
  const rate = String(speed);
  const chapter = chapterAt(props.chapters, time);
  const player = (
    <div
      ref={frame}
      className="vp"
      role="group"
      aria-label={props.label}
      aria-describedby={keysId}
      data-started={started}
      data-playing={playing}
      onKeyDown={onKeyDown}
    >
      <p id={keysId} className="visually-hidden">
        {t('demo.player.keys')}
      </p>
      <video
        ref={video}
        className="vp-video"
        preload="none"
        playsInline
        poster={props.poster}
        crossOrigin="anonymous"
        width={1920}
        height={1080}
        onClick={toggle}
        onPlay={() => {
          setStarted(true);
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
        }}
        onTimeUpdate={(event) => {
          setTime(event.currentTarget.currentTime);
        }}
        onDurationChange={(event) => {
          setDuration(event.currentTarget.duration);
        }}
        onVolumeChange={(event) => {
          setMuted(event.currentTarget.muted);
        }}
      >
        <source src={props.src} type="video/mp4" />
        <track
          kind="captions"
          src={props.captions}
          srcLang={props.locale}
          label={localeInfo[props.locale].nativeName}
        />
        {props.fallback}
      </video>
      {captionsOn && cue !== '' ? (
        <p className="vp-cue" data-testid="video-caption">
          {cue}
        </p>
      ) : null}
      {started ? null : (
        <button type="button" className="vp-big-play" onClick={toggle}>
          <Icon name="play" />
          <span>{t('demo.player.playVideo')}</span>
        </button>
      )}
      {/* Out of reach until the video starts: before that only the big play button is shown. */}
      <div className="vp-bar" inert={!started}>
        {props.chapters.length > 0 && Number.isFinite(duration) ? (
          <span className="vp-marks" aria-hidden="true">
            {props.chapters.slice(1).map((mark) => (
              <i
                key={mark.start}
                style={{ insetInlineStart: `${String(playedPercent(mark.start, duration))}%` }}
              />
            ))}
          </span>
        ) : null}
        <input
          type="range"
          className="vp-position"
          min={0}
          max={Number.isFinite(duration) ? duration : 0}
          step={0.1}
          value={time}
          aria-label={t('demo.player.position')}
          aria-valuetext={`${clock(time)} / ${clock(duration)}`}
          style={{ '--played': `${String(percent)}%` } as CSSProperties}
          onChange={(event) => {
            const v = video.current;
            if (v !== null) v.currentTime = Number(event.currentTarget.value);
          }}
        />
        <div className="vp-buttons">
          <button type="button" className="vp-button" onClick={toggle}>
            <Icon name={playing ? 'pause' : 'play'} />
            <span className="visually-hidden">
              {t(playing ? 'demo.player.pause' : 'demo.player.play')}
            </span>
          </button>
          <button type="button" className="vp-button" onClick={toggleMute}>
            <Icon name={muted ? 'muted' : 'sound'} />
            <span className="visually-hidden">
              {t(muted ? 'demo.player.unmute' : 'demo.player.mute')}
            </span>
          </button>
          <span className="vp-time" aria-hidden="true">
            {clock(time)} / {clock(duration)}
          </span>
          {chapter === null ? null : (
            <span className="vp-chapter" data-testid="video-chapter">
              {chapter.title}
            </span>
          )}
          <span className="vp-spacer" />
          <button
            type="button"
            className="vp-button"
            aria-pressed={captionsOn}
            data-on={captionsOn}
            onClick={() => {
              setCaptionsOn((on) => !on);
            }}
          >
            <Icon name="captions" />
            <span className="visually-hidden">
              {t(captionsOn ? 'demo.player.captionsOff' : 'demo.player.captionsOn')}
            </span>
          </button>
          <button type="button" className="vp-button vp-speed" onClick={changeSpeed}>
            <Icon name="speed" />
            <span aria-hidden="true">{speed === 1 ? null : `${rate}×`}</span>
            <span className="visually-hidden">{t('demo.player.speed', { rate })}</span>
          </button>
          {pipAllowed ? (
            <button type="button" className="vp-button vp-pip" onClick={pictureInPicture}>
              <Icon name="pip" />
              <span className="visually-hidden">{t('demo.player.pictureInPicture')}</span>
            </button>
          ) : null}
          <button type="button" className="vp-button" onClick={toggleFull}>
            <Icon name={full ? 'exitFullscreen' : 'fullscreen'} />
            <span className="visually-hidden">
              {t(full ? 'demo.player.exitFullscreen' : 'demo.player.fullscreen')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
  if (props.chapters.length === 0) return player;
  return (
    <>
      {player}
      <ol className="vp-chapters" aria-label={t('demo.contents')}>
        {props.chapters.map((item) => (
          <li key={item.start}>
            <button
              type="button"
              aria-current={started && item === chapter ? 'true' : undefined}
              onClick={() => {
                openChapter(item);
              }}
            >
              <span className="vp-chapter-number" aria-hidden="true">
                {item.number ?? '★'}
              </span>
              <span className="vp-chapter-title">{item.title}</span>
              <span className="vp-chapter-time">{clock(item.start)}</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
