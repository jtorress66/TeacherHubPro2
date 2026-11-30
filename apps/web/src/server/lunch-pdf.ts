import type { LunchPdfFile } from '@thp/application';

/** The menu PDF as a response: shown in the browser, under the name it was uploaded with. */
export function lunchPdfResponse({ fileName, file }: LunchPdfFile): Response {
  return new Response(new Blob([file.bytes.slice()], { type: 'application/pdf' }), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
