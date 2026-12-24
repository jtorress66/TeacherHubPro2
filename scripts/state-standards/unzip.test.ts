import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { unzip } from './unzip.ts';

/** A zip with one entry, as Office writes it. */
function zipOf(name: string, text: string, method: 0 | 8): Buffer {
  const raw = Buffer.from(text);
  const data = method === 8 ? deflateRawSync(raw) : raw;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(method, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(30 + name.length + data.length, 16);
  return Buffer.concat([local, Buffer.from(name), data, central, Buffer.from(name), end]);
}

describe('unzip', () => {
  it.each([0, 8] as const)('reads an entry stored with method %i', (method) => {
    const file = unzip(zipOf('word/document.xml', 'Niños ≤ 10', method));
    expect(file('word/document.xml')).toBe('Niños ≤ 10');
    expect(file('missing.xml')).toBe('');
  });

  it('refuses a file that is not a zip', () => {
    expect(() => unzip(Buffer.from('<!DOCTYPE html><p>Not found</p>'))).toThrow('Not a zip');
  });
});
