import { describe, expect, it } from 'vitest';
import { lunchPdfResponse } from './lunch-pdf.ts';

describe('lunchPdfResponse', () => {
  it('serves the PDF privately, under its uploaded name, never guessed as another type', async () => {
    const bytes = new TextEncoder().encode('%PDF-1.7');
    const response = lunchPdfResponse({
      fileName: 'Menú de diciembre.pdf',
      file: { bytes, contentType: 'application/pdf' },
    });

    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe(
      "inline; filename*=UTF-8''Men%C3%BA%20de%20diciembre.pdf",
    );
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });
});
