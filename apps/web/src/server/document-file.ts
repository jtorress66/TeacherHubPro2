import type { DocumentFile } from '@thp/application';

/**
 * A posted or returned file as a download. It is never shown inside the site: families' files
 * can hold private papers, and a download cannot run anything on the page.
 */
export function documentFileResponse({ fileName, file }: DocumentFile): Response {
  return new Response(new Blob([file.bytes.slice()], { type: file.contentType }), {
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
