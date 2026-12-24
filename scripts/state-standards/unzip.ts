import { inflateRawSync } from 'node:zlib';

const endMark = 0x06054b50;
const deflated = 8;

/** A zip file's entries as text, by name: enough to read the states' Word and Excel files. */
export function unzip(zip: Buffer): (name: string) => string {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== endMark) end -= 1;
  if (end < 0) throw new Error('Not a zip file');
  const entries = new Map<string, () => string>();
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameEnd = at + 46 + zip.readUInt16LE(at + 28);
    const header = zip.readUInt32LE(at + 42);
    entries.set(zip.toString('utf8', at + 46, nameEnd), () => {
      const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
      const data = zip.subarray(start, start + size);
      return (method === deflated ? inflateRawSync(data) : data).toString('utf8');
    });
    at = nameEnd + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return (name) => entries.get(name)?.() ?? '';
}
