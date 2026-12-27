import { cycle } from './cycle.ts';

// The films' own soundtrack, made from plain waves so there is nothing to license: a sparse night,
// a lift at dawn, then a warm beat with rests, and soft sounds where the camera moves. The same
// film always gets the same music.

export const sampleRate = 44_100;

export interface Stereo {
  readonly left: Float32Array;
  readonly right: Float32Array;
}

export interface Score {
  readonly seconds: number;
  /** When the music turns from night to day; 0 starts in daylight. */
  readonly dayAt: number;
  /** Changes of scene, each with a breath of wind. */
  readonly cuts: readonly number[];
}

const beat = 60 / 96;
const bar = beat * 4;
/** The whole soundtrack fades out over this long. */
const fadeSeconds = 2.4;

const hz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

interface Chord {
  readonly root: number;
  readonly pad: readonly number[];
  readonly pluck: readonly number[];
}
/** C, G over B, A minor 7, F major 7: bright and unhurried. */
const day: readonly Chord[] = [
  { root: 36, pad: [55, 60, 64, 67], pluck: [72, 76, 79, 84, 79, 76, 74, 79] },
  { root: 35, pad: [55, 59, 62, 67], pluck: [71, 74, 79, 83, 79, 74, 71, 74] },
  { root: 33, pad: [55, 57, 60, 64], pluck: [72, 76, 81, 84, 81, 76, 72, 79] },
  { root: 29, pad: [53, 57, 60, 64], pluck: [69, 72, 77, 81, 84, 77, 76, 72] },
];
/** A minor and F: the same key, in the dark. */
const night: readonly Chord[] = [
  { root: 33, pad: [52, 57, 60], pluck: [76, 72] },
  { root: 29, pad: [53, 57, 60], pluck: [77, 72] },
];

/** The same "random" numbers every time. */
function noiseFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2_147_483_648 - 1;
  };
}

const samples = (seconds: number): number => Math.max(0, Math.round(seconds * sampleRate));

function sound(seconds: number, at: (t: number) => number): Float32Array {
  const wave = new Float32Array(samples(seconds));
  for (let i = 0; i < wave.length; i += 1) wave[i] = at(i / sampleRate);
  return wave;
}

/** A soft, slowly opening note: a few harmonics, slightly out of tune with itself. */
function padNote(note: number, detune: number, brightness: number): Float32Array {
  const f = hz(note) * detune;
  const length = bar + 1.6;
  return sound(length, (t) => {
    const envelope = Math.min(1, t / 0.7) * Math.min(1, (length - t) / 1.5);
    let wave = 0;
    for (let k = 1; k <= 5; k += 1) {
      wave += Math.sin(2 * Math.PI * f * k * t) * (brightness ** (k - 1) / k);
    }
    return wave * envelope * 0.04;
  });
}

/** A struck glassy note. */
const pluckNote = (note: number): Float32Array => {
  const f = hz(note);
  return sound(1.5, (t) => {
    const body = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 4.6);
    const shine = Math.sin(2 * Math.PI * f * 2.003 * t) * Math.exp(-t * 8) * 0.42;
    const strike = Math.sin(2 * Math.PI * f * 4.01 * t) * Math.exp(-t * 26) * 0.2;
    return (body + shine + strike) * Math.min(1, t / 0.004) * 0.17;
  });
};

const bassNote = (note: number): Float32Array =>
  sound(beat * 1.7, (t) => {
    const f = hz(note);
    const envelope =
      Math.min(1, t / 0.012) * Math.exp(-t * 1.9) * Math.min(1, (beat * 1.7 - t) / 0.08);
    return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t)) * envelope * 0.26;
  });

const kick = (): Float32Array =>
  sound(
    0.42,
    (t) =>
      Math.sin(2 * Math.PI * (46 * t + 5.2 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 9) * 0.42,
  );

function hat(): Float32Array {
  const noise = noiseFrom(7);
  let last = 0;
  return sound(0.07, (t) => {
    const now = noise();
    const high = now - last;
    last = now;
    return high * Math.exp(-t * 75) * 0.05;
  });
}

function clap(): Float32Array {
  const noise = noiseFrom(21);
  let low = 0;
  return sound(0.26, (t) => {
    low += (noise() - low) * 0.5;
    return low * Math.exp(-t * 19) * Math.min(1, t / 0.003) * 0.15;
  });
}

/** Wind past the camera: noise that opens and closes. */
function wind(): Float32Array {
  const noise = noiseFrom(99);
  let a = 0;
  let b = 0;
  return sound(1.2, (t) => {
    const swell = Math.exp(-(((t - 0.52) / 0.24) ** 2));
    a += (noise() - a) * (0.03 + 0.26 * swell);
    b += (a - b) * 0.08;
    return (a - b) * swell * 0.55;
  });
}

/** Light breaking: a deep bloom under a shimmer. */
const bloom = (): Float32Array =>
  sound(3.4, (t) => {
    const deep =
      Math.sin(2 * Math.PI * (40 * t + 3 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 1.7) * 0.42;
    const shimmer = [84, 88, 91, 96].reduce(
      (sum, note, i) =>
        sum + Math.sin(2 * Math.PI * hz(note) * t + i) * Math.exp(-t * (1.5 + i * 0.3)),
      0,
    );
    return deep * Math.min(1, t / 0.01) + shimmer * Math.min(1, t / 0.25) * 0.032;
  });

/** Room around the dry sound: four echoing walls per side. */
function room(dry: Float32Array, sizes: readonly number[]): Float32Array {
  const wet = new Float32Array(dry.length);
  for (const size of sizes) {
    const line = new Float32Array(size);
    let damp = 0;
    for (let i = 0, at = 0; i < dry.length; i += 1, at = (at + 1) % size) {
      const heard = line[at] ?? 0;
      damp += (heard - damp) * 0.42;
      line[at] = (dry[i] ?? 0) + damp * 0.79;
      wet[i] = (wet[i] ?? 0) + heard * 0.25;
    }
  }
  return wet;
}

export function compose(score: Score): Stereo {
  const length = samples(score.seconds);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const add = (wave: Float32Array, at: number, level = 1, pan = 0) => {
    const start = samples(at);
    const l = level * Math.min(1, 1 - pan);
    const r = level * Math.min(1, 1 + pan);
    for (let i = 0; i < wave.length && start + i < length; i += 1) {
      const value = wave[i] ?? 0;
      left[start + i] = (left[start + i] ?? 0) + value * l;
      right[start + i] = (right[start + i] ?? 0) + value * r;
    }
  };
  const made = new Map<string, Float32Array>();
  const once = (key: string, make: () => Float32Array): Float32Array => {
    const wave = made.get(key) ?? make();
    made.set(key, wave);
    return wave;
  };
  const pad = (chord: Chord, at: number, brightness: number, level: number) => {
    chord.pad.forEach((note, i) => {
      const side = i % 2 === 0 ? -0.35 : 0.35;
      for (const [detune, pan] of [
        [0.9975, side],
        [1.0028, -side],
      ] as const) {
        const key = `pad ${String(note)} ${String(detune)} ${String(brightness)}`;
        add(
          once(key, () => padNote(note, detune, brightness)),
          at,
          level,
          pan,
        );
      }
    });
  };
  const pluck = (note: number, at: number, level: number, pan: number) => {
    add(
      once(`pluck ${String(note)}`, () => pluckNote(note)),
      at,
      level,
      pan,
    );
  };

  for (let n = 0; n * bar * 1.5 < score.dayAt - 0.4; n += 1) {
    const at = n * bar * 1.5;
    const chord = cycle(night, n);
    pad(chord, at, 0.3, 0.8);
    chord.pluck.forEach((note, i) => {
      pluck(note, at + beat * (1 + i * 2.5), 0.5, i % 2 === 0 ? -0.4 : 0.4);
    });
  }
  if (score.dayAt > 0) add(bloom(), score.dayAt, 1);

  // The last bar rings out alone.
  const last = Math.max(0, Math.floor((score.seconds - score.dayAt) / bar) - 1);
  for (let n = 0; n <= last; n += 1) {
    const at = score.dayAt + n * bar;
    const chord = cycle(day, n === last ? 0 : n);
    pad(chord, at, 0.55, 1);
    if (n === last) {
      add(
        once(`bass ${String(chord.root)}`, () => bassNote(chord.root)),
        at,
      );
      break;
    }
    // Sixteen bars at a time: it builds, plays, and rests for the last two.
    const place = n % 16;
    const resting = place >= 14;
    chord.pluck.forEach((note, i) => {
      if (place < 2 && i % 2 === 1) return;
      pluck(note, at + (i * beat) / 2, i % 4 === 0 ? 0.62 : 0.42, i % 2 === 0 ? -0.45 : 0.45);
    });
    if (n < 2 || resting) continue;
    for (const step of [0, 1.5, 2.5]) {
      add(
        once(`bass ${String(chord.root)}`, () => bassNote(chord.root)),
        at + step * beat,
        step === 0 ? 1 : 0.7,
      );
    }
    for (let i = 0; i < 4; i += 1) {
      add(once('kick', kick), at + i * beat, i % 2 === 0 ? 1 : 0.62);
      if (place >= 4) add(once('hat', hat), at + (i + 0.5) * beat, 1, 0.25);
      if (place >= 4 && i % 2 === 1) add(once('clap', clap), at + i * beat, 0.8, -0.1);
    }
  }
  for (const cut of score.cuts) add(once('wind', wind), cut - 0.45, 0.34);

  const wetLeft = room(left, [1557, 1617, 1491, 1422]);
  const wetRight = room(right, [1580, 1640, 1514, 1445]);
  let peak = 1e-6;
  for (let i = 0; i < length; i += 1) {
    left[i] = (left[i] ?? 0) + (wetLeft[i] ?? 0) * 0.3;
    right[i] = (right[i] ?? 0) + (wetRight[i] ?? 0) * 0.3;
    peak = Math.max(peak, Math.abs(left[i] ?? 0), Math.abs(right[i] ?? 0));
  }
  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    const level =
      (0.8 / peak) * Math.min(1, t / 0.5) * Math.min(1, (score.seconds - t) / fadeSeconds);
    left[i] = (left[i] ?? 0) * level;
    right[i] = (right[i] ?? 0) * level;
  }
  return { left, right };
}

/** A 16-bit stereo WAV file of these pieces, one after the other. */
export function toWav(pieces: readonly Stereo[]): Uint8Array {
  const frames = pieces.reduce((sum, piece) => sum + piece.left.length, 0);
  const bytes = new Uint8Array(44 + frames * 4);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + frames * 4, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, frames * 4, true);
  let at = 44;
  for (const { left, right } of pieces) {
    for (let i = 0; i < left.length; i += 1, at += 4) {
      const l = Math.max(-1, Math.min(1, left[i] ?? 0));
      const r = Math.max(-1, Math.min(1, right[i] ?? 0));
      view.setInt16(at, Math.round(l * 32_767), true);
      view.setInt16(at + 2, Math.round(r * 32_767), true);
    }
  }
  return bytes;
}
