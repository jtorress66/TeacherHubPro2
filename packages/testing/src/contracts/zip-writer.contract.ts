import { describe, expect, it } from 'vitest';
import type { ZipWriter } from '@thp/ports';

const decode = (bytes: Uint8Array | undefined) =>
  new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);

/** Every ZipWriter: the files come back out with their names and exact contents. */
export function zipWriterContract(
  name: string,
  make: () => ZipWriter,
  unzip: (bytes: Uint8Array) => Promise<Readonly<Record<string, Uint8Array>>>,
): void {
  describe(`${name} (ZipWriter contract)`, () => {
    it('packs each file under its name with its exact text, accents and line breaks kept', async () => {
      const bytes = await make().zip([
        { name: 'students.csv', text: 'Name\r\nJosé Núñez\r\n' },
        { name: 'classes.csv', text: '﻿Class,Teacher\r\n"Math, 5th",Ms. Lee\r\n' },
      ]);

      expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b]);
      const files = await unzip(bytes);
      expect(Object.keys(files).sort()).toEqual(['classes.csv', 'students.csv']);
      expect(decode(files['students.csv'])).toBe('Name\r\nJosé Núñez\r\n');
      expect(decode(files['classes.csv'])).toBe('﻿Class,Teacher\r\n"Math, 5th",Ms. Lee\r\n');
    });

    it('packs a file of bytes (a PDF, a photo) byte for byte, in its folder', async () => {
      const photo = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 1, 2, 255]);
      const files = await unzip(
        await make().zip([{ name: 'returns/Arte 3/Dani Ortiz/signed.jpg', bytes: photo }]),
      );
      expect(files['returns/Arte 3/Dani Ortiz/signed.jpg']).toEqual(photo);
    });

    it('makes a valid archive with no files', async () => {
      expect(await unzip(await make().zip([]))).toEqual({});
    });
  });
}
