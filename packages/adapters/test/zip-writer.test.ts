import JSZip from 'jszip';
import { zipWriterContract } from '@thp/testing';
import { JsZipWriter } from '../src/documents/jszip-writer.ts';

async function unzip(bytes: Uint8Array): Promise<Record<string, Uint8Array>> {
  const zip = await JSZip.loadAsync(bytes);
  const files = Object.values(zip.files).filter((file) => !file.dir);
  const contents = await Promise.all(files.map((file) => file.async('uint8array')));
  return Object.fromEntries(files.map((file, i) => [file.name, contents[i] ?? new Uint8Array()]));
}

zipWriterContract('JsZipWriter', () => new JsZipWriter(), unzip);
