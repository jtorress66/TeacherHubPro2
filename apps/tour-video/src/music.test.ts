import { describe, expect, it } from 'vitest';
import { compose, sampleRate, toWav } from './music.ts';

const loudness = (wave: Float32Array, from: number, to: number): number => {
  const part = wave.subarray(from * sampleRate, to * sampleRate);
  return Math.sqrt(part.reduce((sum, value) => sum + value * value, 0) / part.length);
};

describe('the films’ soundtrack', () => {
  const score = { seconds: 24, dayAt: 8, cuts: [8, 15] };
  const music = compose(score);
  // Composed here, not in its test: making the notes is slow on a busy computer.
  const again = compose(score);

  it('lasts exactly as long as the film, and never clips', () => {
    expect(music.left).toHaveLength(24 * sampleRate);
    expect(Math.max(...[0, 6, 12, 18].map((s) => loudness(music.left, s, s + 6)))).toBeLessThan(
      0.5,
    );
    expect(music.left.every((value) => Math.abs(value) <= 0.81)).toBe(true);
  });

  it('is quiet at night and opens up by day', () => {
    expect(loudness(music.left, 1, 7)).toBeLessThan(loudness(music.left, 14, 20) * 0.8);
  });

  it('fades to silence at the end', () => {
    expect(loudness(music.right, 23.9, 24)).toBeLessThan(0.02);
  });

  it('is the same every time', () => {
    expect(again.left.every((value, i) => value === music.left[i])).toBe(true);
    expect(again.right.every((value, i) => value === music.right[i])).toBe(true);
  });

  it('is written as a stereo WAV file', () => {
    const wav = toWav([{ left: Float32Array.of(0, 1, -2), right: Float32Array.of(0, 0.5, 0) }]);
    const view = new DataView(wav.buffer);
    expect(new TextDecoder().decode(wav.subarray(0, 4))).toBe('RIFF');
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(40, true)).toBe(12);
    expect(view.getInt16(48, true)).toBe(32_767);
    expect(view.getInt16(52, true)).toBe(-32_767);
  });

  it('joins several pieces into one file, one after the other', () => {
    const piece = { left: Float32Array.of(1), right: Float32Array.of(0) };
    const wav = toWav([piece, { ...piece, left: Float32Array.of(-1) }]);
    const view = new DataView(wav.buffer);
    expect(view.getUint32(40, true)).toBe(8);
    expect(view.getInt16(48, true)).toBe(-32_767);
  });
});
