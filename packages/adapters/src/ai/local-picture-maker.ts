import { deflateSync } from 'node:zlib';
import { err, ok, type Result } from '@thp/domain';
import type { DrawnPicture, PictureMaker, PictureMakerError } from '@thp/ports';

const width = 480;
const height = 320;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** The color at a point: a sky, a sun and two hills. */
function colorAt(x: number, y: number): readonly [number, number, number] {
  if ((x - 370) ** 2 + (y - 80) ** 2 < 40 ** 2) return [255, 209, 102];
  if (y > 230 + 40 * Math.sin(x / 90)) return [72, 170, 120];
  if (y > 200 + 40 * Math.sin(x / 60 + 2)) return [120, 200, 150];
  return [205 + Math.round(y / 10), 232, 250];
}

function landscape(): Uint8Array {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      raw.set(colorAt(x, y), y * (width * 3 + 1) + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', new Uint8Array()),
    ]),
  );
}

/**
 * A free stand-in for illustrations in local runs and tests: the same small landscape for any
 * scene. It never calls the network.
 */
export class LocalPictureMaker implements PictureMaker {
  constructor(private readonly failure: PictureMakerError['code'] | null = null) {}

  draw(): Promise<Result<DrawnPicture, PictureMakerError>> {
    return Promise.resolve(
      this.failure === null
        ? ok({ bytes: landscape(), contentType: 'image/png' as const })
        : err({ code: this.failure }),
    );
  }
}
