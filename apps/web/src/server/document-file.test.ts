import { describe, expect, it } from 'vitest';
import { documentFileResponse } from './document-file.ts';

describe('documentFileResponse', () => {
  it('always downloads the file, under its own name, with its real type and no guessing', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const response = documentFileResponse({
      fileName: 'Permiso firmado.jpg',
      file: { bytes, contentType: 'image/jpeg' },
    });

    expect(response.headers.get('Content-Type')).toBe('image/jpeg');
    expect(response.headers.get('Content-Disposition')).toBe(
      "attachment; filename*=UTF-8''Permiso%20firmado.jpg",
    );
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Content-Security-Policy')).toBe("default-src 'none'; sandbox");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });
});
