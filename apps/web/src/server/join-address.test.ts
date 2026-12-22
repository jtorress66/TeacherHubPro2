import { encode } from 'uqr';
import { describe, expect, it } from 'vitest';
import { joinAddress, joinLink, qrPicture } from './join-address.ts';

describe('how students get to a live game or lesson', () => {
  it('shows an address short enough to type', () => {
    expect(joinAddress('https://teacherhubpro.com')).toBe('teacherhubpro.com/play');
    expect(joinAddress('http://localhost:3100/')).toBe('localhost:3100/play');
  });

  it('opens the join page in the teacher’s language with the PIN filled in, and nothing else', () => {
    expect(joinLink('https://teacherhubpro.com', 'es', '123456')).toBe(
      'https://teacherhubpro.com/es/play?pin=123456',
    );
  });

  it('draws exactly the QR code for the link, with the empty edge scanners need', () => {
    const text = 'https://teacherhubpro.com/en/play?pin=123456';
    const { size, path } = qrPicture(text);
    const { data } = encode(text, { border: 4 });
    expect(size).toBe(data.length);
    const drawn = new Set([...path.matchAll(/M(\d+ \d+)h1v1h-1z/gu)].map((square) => square[1]));
    data.forEach((row, y) => {
      row.forEach((dark, x) => {
        expect(drawn.has(`${String(x)} ${String(y)}`)).toBe(dark);
      });
    });
    expect(data[3]?.some(Boolean)).toBe(false);
  });
});
